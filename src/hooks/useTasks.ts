import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../services/supabase';
import { useAuth } from './useAuth';
import { Task, TaskStatus } from '../types';

export function useTasks() {
    const { profile } = useAuth();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const isMounted = useRef(true);

    const fetchTasks = useCallback(async () => {
        if (!profile?.id) return;
        try {
            setLoading(true);
            setError(null);
            const { data, error: fetchError } = await supabase
                .from('tasks')
                .select('*')
                .eq('assigned_to', profile.id)
                .order('created_at', { ascending: false });

            if (fetchError) throw fetchError;
            if (isMounted.current) setTasks(data ?? []);
        } catch (err: any) {
            if (isMounted.current) setError(err.message);
        } finally {
            if (isMounted.current) setLoading(false);
        }
    }, [profile?.id]);

    useEffect(() => {
        isMounted.current = true;

        if (!profile?.id) {
            setLoading(false);
            return;
        }

        fetchTasks();

        const channel = supabase
            .channel(`tasks-agent-${profile.id}`)
            .on(
                'postgres_changes' as any,
                {
                    event: '*',
                    schema: 'public',
                    table: 'tasks',
                    filter: `assigned_to=eq.${profile.id}`,
                },
                (payload: any) => {
                    if (!isMounted.current) return;

                    if (payload.eventType === 'INSERT') {
                        setTasks(prev => [payload.new as Task, ...prev]);
                    } else if (payload.eventType === 'UPDATE') {
                        setTasks(prev =>
                            prev.map(t => t.id === payload.new.id ? { ...t, ...payload.new } : t)
                        );
                    } else if (payload.eventType === 'DELETE') {
                        setTasks(prev => prev.filter(t => t.id !== payload.old.id));
                    }
                },
            )
            .subscribe();

        return () => {
            isMounted.current = false;
            supabase.removeChannel(channel);
        };
    }, [profile?.id, fetchTasks]);

    return { tasks, loading, isLoading: loading, error, refresh: fetchTasks, refreshTasks: fetchTasks };
}

export function useTask(id: string) {
    const [task, setTask] = useState<Task | null>(null);
    const [updates, setUpdates] = useState<any[]>([]);
    const [media, setMedia] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const isMounted = useRef(true);

    const fetchTask = useCallback(async () => {
        if (!id) return;
        try {
            setLoading(true);
            setError(null);

            // Fetch base task row first (most important for UI)
            const { data: taskData, error: taskError } = await supabase
                .from('tasks')
                .select('*, agent:profiles(name, email)')
                .eq('id', id)
                .single();

            if (taskError) throw taskError;
            if (isMounted.current) setTask(taskData as Task);

            // Fetch updates and media separately so missing tables/relations
            // don't block the main detail screen from loading.
            const [{ data: updatesData }, { data: mediaData }] = await Promise.all([
                supabase
                    .from('task_updates')
                    .select('*')
                    .eq('task_id', id)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('task_media')
                    .select('*')
                    .eq('task_id', id)
                    .order('created_at', { ascending: false }),
            ]);

            if (isMounted.current) {
                setUpdates(updatesData ?? []);
                setMedia(mediaData ?? []);
            }
        } catch (err: any) {
            console.error('[useTask] fetchTask error:', err);
            if (isMounted.current) setError(err.message ?? 'Failed to load task');
        } finally {
            if (isMounted.current) setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        isMounted.current = true;
        fetchTask();

        const channel = supabase
            .channel(`task-detail-${id}`)
            .on(
                'postgres_changes' as any,
                { event: '*', schema: 'public', table: 'tasks', filter: `id=eq.${id}` },
                (payload: any) => {
                    if (isMounted.current && payload.eventType === 'UPDATE') {
                        setTask(prev => prev ? { ...prev, ...payload.new } : null);
                    }
                },
            )
            .on(
                'postgres_changes' as any,
                { event: 'INSERT', schema: 'public', table: 'task_updates', filter: `task_id=eq.${id}` },
                () => { if (isMounted.current) fetchTask(); },
            )
            .on(
                'postgres_changes' as any,
                { event: 'INSERT', schema: 'public', table: 'task_media', filter: `task_id=eq.${id}` },
                () => { if (isMounted.current) fetchTask(); },
            )
            .subscribe();

        return () => {
            isMounted.current = false;
            supabase.removeChannel(channel);
        };
    }, [id, fetchTask]);

    const updateTaskStatus = async (data: { status: TaskStatus; note: string; latitude?: number; longitude?: number }) => {
        try {
            console.log(`[useTask] Attempting update for task ${id}`, data);
            const { error } = await supabase
                .from('tasks')
                .update({
                    status: data.status,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id);

            if (error) {
                console.error('[useTask] updateTaskStatus database error:', error);
                Alert.alert('Database Error', `Status update failed: ${error.message} (${error.code})`);
                return false;
            }

            // Also log to task_updates for audit trail
            const { error: updateError } = await supabase
                .from('task_updates')
                .insert({
                    task_id: id,
                    status: data.status,
                    note: data.note,
                    latitude: data.latitude,
                    longitude: data.longitude
                });

            if (updateError) {
                console.warn('[useTask] Audit log entry failed:', updateError.message);
                // We don't return false here as the main task status DID update
            }

            console.log('[useTask] Update successful');
            await fetchTask();
            return true;
        } catch (err: any) {
            console.error('[useTask] updateTaskStatus catch block:', err);
            Alert.alert('System Error', `Fatal error during status update: ${err.message || 'Unknown'}`);
            return false;
        }
    };

    return {
        task,
        loading,
        isLoading: loading,
        error,
        refresh: fetchTask,
        refreshTask: fetchTask,
        updates,
        media,
        updateTaskStatus,
    };
}
