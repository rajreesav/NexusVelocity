import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';
import { supabase } from './supabase';
import { decode } from 'base64-arraybuffer';
import { MediaType, TaskMedia } from '../types';

const BUCKET = 'task-media';

// ─── Image Picking ────────────────────────────────────────────────────────────

export async function pickImageFromCamera(): Promise<ImagePicker.ImagePickerAsset | null> {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera access is needed to capture site photos.');
        return null;
    }

    const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
    });

    if (!result.canceled && result.assets?.[0]?.base64) {
        return result.assets[0];
    }
    return null;
}

export async function pickImageFromGallery(): Promise<ImagePicker.ImagePickerAsset | null> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
        Alert.alert('Permission Required', 'Photo library access is needed.');
        return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
    });

    if (!result.canceled && result.assets?.[0]?.base64) {
        return result.assets[0];
    }
    return null;
}

// Show action sheet to let user choose source
export async function pickImage(): Promise<ImagePicker.ImagePickerAsset | null> {
    return new Promise((resolve) => {
        Alert.alert(
            'Add Photo Evidence',
            'Choose image source',
            [
                {
                    text: 'Camera',
                    onPress: () => pickImageFromCamera().then(resolve),
                },
                {
                    text: 'Gallery',
                    onPress: () => pickImageFromGallery().then(resolve),
                },
                {
                    text: 'Cancel',
                    onPress: () => resolve(null),
                    style: 'cancel',
                },
            ],
            { cancelable: true }
        );
    });
}

// ─── Upload ───────────────────────────────────────────────────────────────────

export async function uploadTaskImage(
    taskId: string,
    type: MediaType,
    base64: string,
    mimeType = 'image/jpeg',
): Promise<TaskMedia> {
    const fileName = `${taskId}/${type}_${Date.now()}.jpg`;

    console.log(`[Storage] Uploading ${type} photo for task ${taskId}...`);

    const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .upload(fileName, decode(base64), { contentType: mimeType });

    if (storageError) {
        console.error('[Storage] Upload error:', storageError);
        throw new Error(`Storage upload failed: ${storageError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(fileName);

    const { data, error: dbError } = await supabase
        .from('task_media')
        .insert({ task_id: taskId, image_url: publicUrl, type })
        .select()
        .single();

    if (dbError) {
        console.error('[Storage] DB entry error:', dbError);
        throw new Error(`Database registration failed: ${dbError.message}`);
    }

    console.log('[Storage] Image uploaded and registered successfully');
    return data as TaskMedia;
}

export async function deleteTaskImage(taskId: string, mediaId: string, imageUrl: string): Promise<void> {
    // Extract path from public URL
    const urlParts = imageUrl.split(`/${BUCKET}/`);
    if (urlParts[1]) {
        await supabase.storage.from(BUCKET).remove([urlParts[1]]);
    }
    await supabase.from('task_media').delete().eq('id', mediaId);
}
