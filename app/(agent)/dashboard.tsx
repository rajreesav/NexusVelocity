import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, FlatList, RefreshControl,
    TouchableOpacity, Animated, StatusBar, Dimensions, ScrollView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/hooks/useAuth';
import { useTasks } from '../../src/hooks/useTasks';
import { syncQueue } from '../../src/services/sync';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '../../src/theme';
import { TaskStatus } from '../../src/types';
import TaskCard from '../../src/components/TaskCard';
import OfflineBanner from '../../src/components/OfflineBanner';
import EmptyState from '../../src/components/EmptyState';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { BarChart3, Bell, Activity, Search, Settings as SettingsIcon, Sun, Moon, Zap } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const STATS_CONFIG = [
    { label: 'ACTIVE', key: 'assigned', color: Colors.warning, grad: 'gradPending', icon: Activity },
    { label: 'IN FIELD', key: 'in_progress', color: Colors.accent, grad: 'gradActive', icon: Zap },
    { label: 'FIXED', key: 'completed', color: Colors.success, grad: 'gradSuccess', icon: BarChart3 },
];

export default function AgentDashboard() {
    const { profile } = useAuth();
    const { colors, toggleTheme, isDark } = useTheme();
    const { tasks, isLoading, refreshTasks } = useTasks();
    const [filter, setFilter] = useState<TaskStatus | 'all'>('all');
    const [refreshing, setRefreshing] = useState(false);
    const router = useRouter();

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
    }, []);

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([refreshTasks(), syncQueue()]);
        setRefreshing(false);
    };

    const stats = {
        assigned: tasks.filter(t => t.status === 'assigned').length,
        in_progress: tasks.filter(t => t.status === 'in_progress').length,
        completed: tasks.filter(t => t.status === 'completed').length,
    };

    const filteredTasks = filter === 'all'
        ? tasks
        : tasks.filter(t => t.status === filter);

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
            <LinearGradient colors={colors.gradPrimary as any} style={StyleSheet.absoluteFill} />

            <SafeAreaView style={styles.safe} edges={['top']}>
                <Animated.View style={[styles.content, { opacity: fadeAnim }]}>

                    <View style={styles.topBar}>
                        <View style={styles.profileRow}>
                            <View style={[styles.avatar, { borderColor: colors.accent, backgroundColor: colors.primaryLight }]}>
                                <Text style={[styles.avatarText, { color: colors.text }]}>{profile?.name?.[0] || 'A'}</Text>
                                <View style={[styles.onlineDot, { borderColor: colors.background }]} />
                            </View>
                            <View>
                                <Text style={[styles.greeting, { color: colors.textMuted }]}>Command Center</Text>
                                <Text style={[styles.profileName, { color: colors.text }]}>{profile?.name}</Text>
                            </View>
                        </View>
                        <View style={styles.topActions}>
                            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]} onPress={toggleTheme}>
                                {isDark ? <Sun size={20} color={colors.textInverse} /> : <Moon size={20} color={colors.text} />}
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                                <Bell size={20} color={colors.text} />
                                <View style={[styles.notifBadge, { borderColor: colors.background }]} />
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                                <SettingsIcon size={20} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={[styles.statsSurface, { borderColor: colors.border }]}>
                        <LinearGradient
                            colors={isDark ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)'] : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.05)'] as any}
                            style={styles.statsGlass}
                        />
                        <View style={styles.statsRow}>
                            {STATS_CONFIG.map((conf) => (
                                <View key={conf.key} style={[styles.statBoxCard, { borderColor: 'rgba(255,255,255,0.1)' }]}>
                                    <LinearGradient
                                        colors={colors[conf.grad as keyof typeof colors] as any}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={StyleSheet.absoluteFill}
                                    />
                                    <LinearGradient
                                        colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0)'] as any}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.shine}
                                    />
                                    <View style={styles.bgIconWrapper}>
                                        <conf.icon size={60} color="#FFF" opacity={0.1} />
                                    </View>
                                    <Text style={[styles.statVal, { color: '#FFF' }]}>{stats[conf.key as keyof typeof stats]}</Text>
                                    <View style={[styles.statLabelWrapper, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                        <Text style={[styles.statLabel, { color: '#FFF' }]}>{conf.label}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>

                        <View style={styles.chartSection}>
                            <View style={styles.chartHeader}>
                                <Activity size={14} color={colors.textMuted} />
                                <Text style={[styles.chartTitle, { color: colors.textLight }]}>OPERATIONAL THROUGHPUT (Weekly)</Text>
                            </View>
                            <View style={styles.chartBarRow}>
                                {Array.from({ length: 7 }).map((_, i) => {
                                    const date = new Date();
                                    date.setDate(date.getDate() - (6 - i));
                                    const dayStr = date.toISOString().split('T')[0];
                                    const count = tasks.filter(t => t.status === 'completed' && t.updated_at && t.updated_at.startsWith(dayStr)).length;
                                    const maxCount = Math.max(...Array.from({ length: 7 }).map((_, j) => {
                                        const d = new Date();
                                        d.setDate(d.getDate() - (6 - j));
                                        return tasks.filter(t => t.status === 'completed' && t.updated_at && t.updated_at.startsWith(d.toISOString().split('T')[0])).length;
                                    }), 3);
                                    const height = Math.max((count / maxCount) * 100, 10);

                                    return (
                                        <View key={i} style={styles.chartBarCol}>
                                            <View style={[styles.chartBarTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }]}>
                                                <LinearGradient
                                                    colors={(i === 6 ? colors.gradAccent : (isDark ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'] : ['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.1)'])) as any}
                                                    style={[styles.chartBar, { height: `${height}%` }]}
                                                />
                                            </View>
                                        </View>
                                    );
                                })}
                            </View>
                        </View>
                    </View>

                    <OfflineBanner />

                    <View style={styles.filterSection}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
                            <TouchableOpacity
                                style={[styles.filterChip, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)', borderColor: colors.border }, filter === 'all' && [styles.filterChipActive, { backgroundColor: colors.accent, borderColor: colors.accent }]]}
                                onPress={() => setFilter('all')}
                            >
                                <Text style={[styles.filterText, { color: colors.textMuted }, filter === 'all' && [styles.filterTextActive, { color: '#FFF' }]]}>ALL OPS</Text>
                            </TouchableOpacity>
                            {STATS_CONFIG.map(conf => (
                                <TouchableOpacity
                                    key={conf.key}
                                    style={[styles.filterChip, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)', borderColor: colors.border }, filter === conf.key && { backgroundColor: conf.color + '20', borderColor: conf.color + '40' }]}
                                    onPress={() => setFilter(conf.key as TaskStatus)}
                                >
                                    <View style={[styles.dot, { backgroundColor: conf.color }]} />
                                    <Text style={[styles.filterText, { color: colors.textMuted }, filter === conf.key && { color: isDark ? colors.textInverse : colors.text }]}>{conf.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity style={styles.searchBtn}>
                            <Search size={18} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    <FlatList
                        data={filteredTasks}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                            <TaskCard
                                task={item}
                                onPress={() => router.push(`/(agent)/tasks/${item.id}`)}
                            />
                        )}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={<BarChart3 size={48} color={colors.textLight} />}
                                title="Static Shield"
                                subtitle="No active mission profiles found for selected sector."
                            />
                        }
                    />
                </Animated.View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    safe: { flex: 1 },
    content: { flex: 1 },
    topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg },
    profileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
    avatarText: { fontSize: 18, fontWeight: '800', color: Colors.textInverse },
    onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.success, borderWidth: 2, borderColor: Colors.primary },
    greeting: { fontSize: 12, color: Colors.textMuted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
    profileName: { fontSize: 20, fontWeight: '900' },
    topActions: { flexDirection: 'row', gap: Spacing.sm },
    iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    notifBadge: { position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.danger, borderWidth: 1, borderColor: Colors.primary },
    statsSurface: { marginHorizontal: Spacing.xl, marginVertical: Spacing.md },
    statsGlass: { ...StyleSheet.absoluteFillObject },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
    statBoxCard: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: Spacing.xl,
        borderRadius: Radius.xxl,
        borderWidth: 1,
        overflow: 'hidden',
        ...Shadow.md,
    },
    shine: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '40%',
        transform: [{ skewY: '-15deg' }],
    },
    bgIconWrapper: {
        position: 'absolute',
        bottom: -10,
        right: -10,
    },
    statVal: {
        fontSize: 28,
        fontWeight: '900',
        marginBottom: 6,
        textShadowColor: 'rgba(0,0,0,0.1)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    statLabelWrapper: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    statLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
    chartSection: { padding: Spacing.xl, paddingTop: 0 },
    chartHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.lg },
    chartTitle: { fontSize: 10, fontWeight: '800', color: Colors.textLight, letterSpacing: 1 },
    chartBarRow: { flexDirection: 'row', height: 60, alignItems: 'flex-end', justifyContent: 'space-between' },
    chartBarCol: { width: (width - Spacing.xl * 4) / 7 - 4, height: '100%', alignItems: 'center' },
    chartBarTrack: { width: 8, height: '100%', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 4, justifyContent: 'flex-end' },
    chartBar: { width: '100%', borderRadius: 4 },
    filterSection: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.md },
    filterScroll: { paddingHorizontal: Spacing.xl, gap: Spacing.sm },
    filterChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: Radius.lg, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
    filterChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
    dot: { width: 6, height: 6, borderRadius: 3 },
    filterText: { fontSize: 12, fontWeight: '800', color: Colors.textMuted, letterSpacing: 0.5 },
    filterTextActive: { color: Colors.textInverse },
    searchBtn: { paddingRight: Spacing.xl, paddingLeft: Spacing.md },
    listContent: { paddingBottom: Spacing.xl * 2 },
});
