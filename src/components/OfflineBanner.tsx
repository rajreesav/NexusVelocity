import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getQueueLength } from '../services/sync';
import { useTheme } from '../context/ThemeContext';
import { Colors, FontSize, FontWeight, Spacing, Shadow } from '../theme';

interface OfflineBannerProps {
    isOffline?: boolean;
    onSync?: () => void;
}

export default function OfflineBanner({ isOffline = false, onSync }: OfflineBannerProps) {
    const { colors } = useTheme();
    const [queueCount, setQueueCount] = useState(0);

    useEffect(() => {
        getQueueLength().then(setQueueCount).catch(() => setQueueCount(0));
    }, [isOffline]);

    if (!isOffline && queueCount === 0) return null;

    if (isOffline) {
        return (
            <View style={[styles.offline, { backgroundColor: colors.primaryLight }]}>
                <LinearGradient colors={colors.gradPrimary as any} style={StyleSheet.absoluteFill} />
                <View style={[styles.dot, { backgroundColor: colors.offline }]} />
                <Text style={[styles.offlineText, { color: colors.textLight }]}>
                    Offline Mode{queueCount > 0 ? ` · ${queueCount} update${queueCount > 1 ? 's' : ''} pending` : ''}
                </Text>
            </View>
        );
    }

    if (queueCount > 0) {
        return (
            <TouchableOpacity style={[styles.syncing, { backgroundColor: colors.warning + '1A' }]} onPress={onSync} activeOpacity={0.8}>
                <View style={[styles.dot, { backgroundColor: colors.warning }]} />
                <Text style={[styles.syncingText, { color: colors.warning }]}>
                    {queueCount} update{queueCount > 1 ? 's' : ''} pending sync
                </Text>
                <Text style={[styles.syncAction, { color: colors.accent }]}>Sync Now</Text>
            </TouchableOpacity>
        );
    }

    return null;
}

const styles = StyleSheet.create({
    offline: {
        backgroundColor: Colors.primaryLight,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.base,
        gap: Spacing.sm,
    },
    syncing: {
        backgroundColor: 'rgba(234,179,8,0.1)',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.base,
        gap: Spacing.sm,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: Colors.offline,
    },
    offlineText: {
        fontSize: FontSize.sm,
        color: Colors.textLight,
        fontWeight: FontWeight.medium,
        flex: 1,
    },
    syncingText: {
        fontSize: FontSize.sm,
        color: Colors.warning,
        fontWeight: FontWeight.medium,
        flex: 1,
    },
    syncAction: {
        fontSize: FontSize.sm,
        color: Colors.accent,
        fontWeight: FontWeight.bold,
    },
});
