import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

export type UserRole = 'admin' | 'agent';

export interface Profile {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    push_token?: string | null;
    created_at: string;
}

// Single canonical source for TaskStatus — do NOT re-define elsewhere
export type TaskStatus = 'assigned' | 'in_progress' | 'completed';

export interface Task {
    id: string;
    title: string;
    description: string | null;
    client_name: string | null;
    status: TaskStatus;
    assigned_to: string | null;
    latitude: number | null;
    longitude: number | null;
    created_at: string;
    updated_at: string;
    // Joined relations
    task_updates?: TaskUpdate[];
    task_media?: TaskMedia[];
    profiles?: { name: string; email: string } | null;
    agent?: { name: string; email: string } | null;
    // Local-only offline state
    pending_sync?: boolean;
}

export interface TaskUpdate {
    id: string;
    task_id: string;
    agent_id?: string | null;
    status: TaskStatus;
    note: string | null;
    latitude?: number | null;
    longitude?: number | null;
    created_at: string;
}

export type MediaType = 'before' | 'after';

export interface TaskMedia {
    id: string;
    task_id: string;
    image_url: string;
    type: MediaType;
    created_at: string;
}

export interface SyncQueueItem {
    id: string;
    type: 'status_update' | 'media_upload';
    payload: StatusUpdatePayload | MediaUploadPayload;
    timestamp: number;
    retries: number;
}

export interface StatusUpdatePayload {
    taskId: string;
    status: TaskStatus;
    note: string | null;
    latitude: number | null;
    longitude: number | null;
}

export interface MediaUploadPayload {
    taskId: string;
    type: MediaType;
    base64: string;
    mimeType: string;
}
