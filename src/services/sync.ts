import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { AppState, AppStateStatus } from 'react-native';
import { supabase } from './supabase';
import { SyncQueueItem, StatusUpdatePayload, MediaUploadPayload } from '../types';
import { decode } from 'base64-arraybuffer';

const QUEUE_KEY = 'nv_offline_sync_queue';
const MAX_RETRIES = 5;

// ─── Queue Management ─────────────────────────────────────────────────────────

export async function getQueue(): Promise<SyncQueueItem[]> {
    try {
        const raw = await AsyncStorage.getItem(QUEUE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export async function getQueueLength(): Promise<number> {
    const q = await getQueue();
    return q.length;
}

async function saveQueue(queue: SyncQueueItem[]): Promise<void> {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export async function addToQueue(
    type: SyncQueueItem['type'],
    payload: StatusUpdatePayload | MediaUploadPayload,
): Promise<void> {
    const queue = await getQueue();
    queue.push({
        // Use crypto.randomUUID if available, else fallback
        id: typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        type,
        payload,
        timestamp: Date.now(),
        retries: 0,
    });
    await saveQueue(queue);
}

export async function queueOfflineUpdate(
    taskId: string,
    payload: Omit<StatusUpdatePayload, 'taskId'>,
): Promise<void> {
    await addToQueue('status_update', {
        taskId,
        status: payload.status,
        note: payload.note,
        latitude: payload.latitude,
        longitude: payload.longitude,
    });
}

export async function queueOfflineMedia(
    taskId: string,
    base64: string,
    type: MediaUploadPayload['type'],
    mimeType: string = 'image/jpeg',
): Promise<void> {
    await addToQueue('media_upload', {
        taskId,
        base64,
        type,
        mimeType,
    });
}

// ─── Sync Execution ───────────────────────────────────────────────────────────

export async function syncQueue(): Promise<{ synced: number; failed: number }> {
    const network = await Network.getNetworkStateAsync();
    if (!network.isConnected) return { synced: 0, failed: 0 };

    const queue = await getQueue();
    if (queue.length === 0) return { synced: 0, failed: 0 };

    const remaining: SyncQueueItem[] = [];
    let synced = 0;
    let failed = 0;

    for (const item of queue) {
        try {
            if (item.type === 'status_update') {
                const p = item.payload as StatusUpdatePayload;

                const { error: taskError } = await supabase
                    .from('tasks')
                    .update({ status: p.status, updated_at: new Date().toISOString() })
                    .eq('id', p.taskId);
                if (taskError) throw taskError;

                const { error: updateError } = await supabase
                    .from('task_updates')
                    .insert({
                        task_id: p.taskId,
                        status: p.status,
                        note: p.note,
                        latitude: p.latitude,
                        longitude: p.longitude,
                    });
                if (updateError) throw updateError;

                synced++;
            } else if (item.type === 'media_upload') {
                const p = item.payload as MediaUploadPayload;
                const fileName = `${p.taskId}/${p.type}_${Date.now()}.jpg`;

                const { error: storageError } = await supabase.storage
                    .from('task-media')
                    .upload(fileName, decode(p.base64), { contentType: p.mimeType });
                if (storageError) throw storageError;

                const { data: { publicUrl } } = supabase.storage
                    .from('task-media')
                    .getPublicUrl(fileName);

                const { error: dbError } = await supabase
                    .from('task_media')
                    .insert({ task_id: p.taskId, image_url: publicUrl, type: p.type });
                if (dbError) throw dbError;

                synced++;
            }
        } catch (error) {
            console.error('[Sync] Failed item', item.id, error);
            const updatedItem = { ...item, retries: item.retries + 1 };
            if (updatedItem.retries < MAX_RETRIES) {
                remaining.push(updatedItem);
            } else {
                console.warn('[Sync] Item exceeded max retries, dropping:', item.id);
            }
            failed++;
        }
    }

    await saveQueue(remaining);
    return { synced, failed };
}

// ─── Auto-sync on AppState & Network Changes ──────────────────────────────────

let _autoSyncSetup = false;

export function setupAutoSync(): () => void {
    if (_autoSyncSetup) return () => { };
    _autoSyncSetup = true;

    // Sync when app comes to foreground
    const appStateSub = AppState.addEventListener('change', (state: AppStateStatus) => {
        if (state === 'active') {
            syncQueue().catch(console.error);
        }
    });

    // Initial sync attempt
    syncQueue().catch(console.error);

    return () => {
        appStateSub.remove();
        _autoSyncSetup = false;
    };
}
