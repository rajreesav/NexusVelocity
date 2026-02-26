import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../services/supabase';
import { Task, Profile } from '../types';

export function useAdminTasks() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [agents, setAgents] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const isMounted = useRef(true);

    const fetchTasks = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            const [{ data: taskData, error: taskError }, { data: agentData, error: agentError }] =
                await Promise.all([
                    supabase
                        .from('tasks')
                        .select('*, profiles(name, email)')
                        .order('created_at', { ascending: false }),
                    supabase
                        .from('profiles')
                        .select('*')
                        .eq('role', 'agent')
                        .order('name'),
                ]);

            if (taskError) throw taskError;
            if (agentError) throw agentError;

            if (isMounted.current) {
                setTasks(taskData ?? []);
                setAgents(agentData ?? []);
            }
        } catch (err: any) {
            if (isMounted.current) setError(err.message);
        } finally {
            if (isMounted.current) setLoading(false);
        }
    }, []);

    useEffect(() => {
        isMounted.current = true;
        fetchTasks();

        // Targeted realtime: update state in-place instead of full refetch
        const channel = supabase
            .channel('admin-tasks-realtime')
            .on(
                'postgres_changes' as any,
                { event: 'INSERT', schema: 'public', table: 'tasks' },
                (payload: any) => {
                    if (!isMounted.current) return;
                    // New task — prepend (need to fetch full row with joined profile)
                    fetchTasks();
                },
            )
            .on(
                'postgres_changes' as any,
                { event: 'UPDATE', schema: 'public', table: 'tasks' },
                (payload: any) => {
                    if (!isMounted.current) return;
                    setTasks(prev =>
                        prev.map(t => t.id === payload.new.id ? { ...t, ...payload.new } : t)
                    );
                },
            )
            .on(
                'postgres_changes' as any,
                { event: 'DELETE', schema: 'public', table: 'tasks' },
                (payload: any) => {
                    if (!isMounted.current) return;
                    setTasks(prev => prev.filter(t => t.id !== payload.old.id));
                },
            )
            .subscribe();

        return () => {
            isMounted.current = false;
            supabase.removeChannel(channel);
        };
    }, [fetchTasks]);

    const createTask = async (data: {
        title: string;
        description: string;
        client_name: string;
        assigned_to: string;
        latitude?: number | null;
        longitude?: number | null;
    }) => {
        try {
            const { data: task, error } = await supabase
                .from('tasks')
                .insert({
                    ...data,
                    status: 'assigned',
                    updated_at: new Date().toISOString(),
                })
                .select('*, profiles(name, email)')
                .single();

            if (error) throw error;

            // Optimistically or immediately update local state to ensure it shows up
            if (isMounted.current && task) {
                setTasks(prev => [task as Task, ...prev]);
            }

            return task as Task;
        } catch (err: any) {
            console.error('[useAdminTasks] createTask error:', err);
            throw err;
        }
    };

    const assignTask = async (taskId: string, agentId: string) => {
        const { data, error } = await supabase
            .from('tasks')
            .update({ assigned_to: agentId, status: 'assigned', updated_at: new Date().toISOString() })
            .eq('id', taskId)
            .select()
            .single();

        if (error) throw error;
        return data as Task;
    };

    const deleteTask = async (taskId: string) => {
        const { error } = await supabase.from('tasks').delete().eq('id', taskId);
        if (error) throw error;
    };

    return { tasks, agents, loading, isLoading: loading, error, refresh: fetchTasks, refreshData: fetchTasks, createTask, assignTask, deleteTask };
}
