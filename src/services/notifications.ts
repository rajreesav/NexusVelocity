import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// CRITICAL: expo-notifications remote push functionality was REMOVED from Expo Go in SDK 53+.
// To prevent the app from crashing in Expo Go, we must NOT import or require the library
// unless we are in a standalone/development build.

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
let Notifications: any = null;

if (!isExpoGo) {
    try {
        Notifications = require('expo-notifications');

        // Configure foreground notification display
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: true,
                shouldPlaySound: true,
                shouldSetBadge: true,
                shouldShowBanner: true,
                shouldShowList: true,
            }),
        });
    } catch (e) {
        console.log('[Push] Notification library not found or failed to load.');
    }
} else {
    console.log('[Push] Running in Expo Go: Push notifications are disabled to prevent crash.');
}

export async function registerForPushNotifications(): Promise<string | null> {
    if (isExpoGo || !Notifications) {
        console.log('[Push] Skipping registration: Not supported in Expo Go.');
        return null;
    }

    if (!Device.isDevice) {
        console.log('[Push] Must use physical device for push notifications');
        return null;
    }

    try {
        // Android notification channel
        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('tasks', {
                name: 'Task Notifications',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#3B82F6',
            });
        }

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            console.log('[Push] Permission denied');
            return null;
        }

        const tokenData = await Notifications.getExpoPushTokenAsync({
            projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
        });

        return tokenData.data;
    } catch (e) {
        console.log('[Push] Token registration failed:', e);
        return null;
    }
}

export async function savePushToken(userId: string, token: string): Promise<void> {
    const { error } = await supabase
        .from('profiles')
        .update({ push_token: token })
        .eq('id', userId);

    if (error) {
        console.error('[Push] Failed to save push token:', error.message);
    }
}

/**
 * Send push notification via Expo Push API.
 */
export async function sendPushNotification(
    expoPushToken: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
): Promise<void> {
    await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            to: expoPushToken,
            sound: 'default',
            title,
            body,
            data: data ?? {},
            channelId: 'tasks',
        }),
    });
}

export function setupNotificationListeners(
    onNotification: (n: any) => void,
    onResponse: (r: any) => void,
): () => void {
    if (isExpoGo || !Notifications) return () => { };

    const notifSub = Notifications.addNotificationReceivedListener(onNotification);
    const responseSub = Notifications.addNotificationResponseReceivedListener(onResponse);

    return () => {
        notifSub.remove();
        responseSub.remove();
    };
}
