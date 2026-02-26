import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Task, TaskStatus } from '../types';
import StatusBadge from './StatusBadge';
import { ChevronRight, Calendar, MapPin, User, Hash } from 'lucide-react-native';

interface TaskCardProps {
    task: Task;
    onPress: () => void;
    showAgent?: boolean;
}

export default function TaskCard({ task, onPress, showAgent = false }: TaskCardProps) {
    const { colors, isDark } = useTheme();
    const isOffline = task.pending_sync;

    return (
        <TouchableOpacity
            style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }, isOffline && styles.offline]}
            onPress={onPress}
            activeOpacity={0.8}
        >
            <LinearGradient
                colors={isDark ? ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.01)'] : ['rgba(0,0,0,0.01)', 'rgba(0,0,0,0.03)'] as any}
                style={StyleSheet.absoluteFill}
            />

            <View style={styles.statusStrip}>
                <View style={[styles.statusDot, { backgroundColor: (colors.status[task.status as keyof typeof colors.status] as string) || colors.accent }]} />
            </View>

            <View style={styles.cardContent}>
                <View style={styles.header}>
                    <View style={[styles.idBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}>
                        <Hash size={10} color={colors.accent} />
                        <Text style={[styles.idText, { color: colors.textMuted }]}>{task.id.slice(0, 8).toUpperCase()}</Text>
                    </View>
                    <StatusBadge status={task.status} />
                </View>

                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{task.title}</Text>

                <View style={styles.infoGrid}>
                    <View style={[styles.infoItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }]}>
                        <MapPin size={14} color={colors.textMuted} />
                        <Text style={[styles.infoText, { color: colors.textLight }]} numberOfLines={1}>{task.client_name || 'Generic Site'}</Text>
                    </View>
                    <View style={[styles.infoItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }]}>
                        <Calendar size={14} color={colors.textMuted} />
                        <Text style={[styles.infoText, { color: colors.textLight }]}>{new Date(task.created_at).toLocaleDateString()}</Text>
                    </View>
                    {showAgent && task.agent && (
                        <View style={[styles.infoItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }]}>
                            <User size={14} color={colors.accent} />
                            <Text style={[styles.infoText, { color: colors.accent, fontWeight: '700' }]}>{task.agent.name}</Text>
                        </View>
                    )}
                </View>

                {isOffline && (
                    <View style={styles.syncBadge}>
                        <Text style={styles.syncText}>AWAITING SYNC</Text>
                    </View>
                )}
            </View>

            <View style={[styles.actionBtn, { borderLeftColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}>
                <ChevronRight size={20} color={colors.textLight} />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: Spacing.xl,
        marginVertical: Spacing.sm,
        borderRadius: Radius.xl,
        flexDirection: 'row',
        overflow: 'hidden',
        borderWidth: 1,
        ...Platform.select({
            ios: {
                shadowColor: Shadow.sm.shadowColor,
                shadowOffset: Shadow.sm.shadowOffset,
                shadowOpacity: Shadow.sm.shadowOpacity,
                shadowRadius: Shadow.sm.shadowRadius,
            },
            android: { elevation: 2 },
        }),
    },
    offline: {
        borderColor: Colors.warning + '40',
        borderStyle: 'dashed',
    },
    statusStrip: {
        width: 4,
        alignItems: 'center',
        paddingTop: Spacing.md,
    },
    statusDot: {
        width: 4,
        height: 24,
        borderTopRightRadius: 2,
        borderBottomRightRadius: 2,
    },
    cardContent: {
        flex: 1,
        padding: Spacing.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    idBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        gap: 4,
    },
    idText: {
        fontSize: 10,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        color: Colors.textMuted,
        fontWeight: 'bold',
    },
    title: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textInverse,
        marginBottom: Spacing.md,
    },
    infoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.md,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.03)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    infoText: {
        fontSize: 12,
        color: Colors.textLight,
        fontWeight: '500',
    },
    actionBtn: {
        justifyContent: 'center',
        paddingHorizontal: Spacing.md,
        borderLeftWidth: 1,
        borderLeftColor: 'rgba(255,255,255,0.05)',
    },
    syncBadge: {
        marginTop: Spacing.sm,
        backgroundColor: Colors.warning + '20',
        paddingVertical: 2,
        paddingHorizontal: 6,
        borderRadius: 4,
        alignSelf: 'flex-start',
    },
    syncText: {
        fontSize: 9,
        fontWeight: '900',
        color: Colors.warning,
        letterSpacing: 1,
    },
});
