import React, { useEffect, useRef } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/hooks/useAuth';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import { setupAutoSync } from '../src/services/sync';
import { Colors } from '../src/theme';

function RootNavigation() {
    const { session, profile, isLoading } = useAuth();
    const segments = useSegments();
    const router = useRouter();
    const hasRedirected = useRef(false);

    useEffect(() => {
        if (isLoading) return;

        const inAuthGroup = segments[0] === '(auth)';
        const inAgentGroup = segments[0] === '(agent)';
        const inAdminGroup = segments[0] === '(admin)';

        if (!session) {
            if (!inAuthGroup) {
                router.replace('/(auth)/welcome');
            }
            hasRedirected.current = false;
            return;
        }

        // If we have a session but NO profile, we can't proceed to agent/admin areas
        if (!profile) {
            if (!inAuthGroup) {
                console.warn('[RootNavigation] Session exists but no profile found. Redirecting to welcome.');
                router.replace('/(auth)/welcome');
            }
            return;
        }

        if (profile.role === 'admin' && inAdminGroup) return;
        if (profile.role === 'agent' && inAgentGroup) return;

        if (profile.role === 'admin') {
            router.replace('/(admin)/dashboard');
        } else if (profile.role === 'agent') {
            router.replace('/(agent)/dashboard');
        }
    }, [session, profile, isLoading, segments]);

    useEffect(() => {
        const cleanup = setupAutoSync();
        return cleanup;
    }, []);

    if (isLoading) {
        return (
            <View style={{ flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={{ marginTop: 16, color: Colors.textMuted }}>
                    Initializing workspace...
                </Text>
            </View>
        );
    }

    return <Slot />;
}

export default function RootLayout() {
    return (
        <AuthProvider>
            <ThemeProvider>
                <RootNavigation />
            </ThemeProvider>
        </AuthProvider>
    );
}
