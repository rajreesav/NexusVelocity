import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, FlatList, RefreshControl,
    TouchableOpacity, Animated, StatusBar, ScrollView, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAdminTasks } from '../../src/hooks/useAdminTasks';
import { useAuth } from '../../src/hooks/useAuth';
import { Colors, Spacing, Radius, Shadow } from '../../src/theme';
import TaskCard from '../../src/components/TaskCard';
import EmptyState from '../../src/components/EmptyState';
import CreateTaskModal from '../../src/components/CreateTaskModal';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { Plus, Users, BarChart3, Filter, Search, ChevronDown, Activity, Zap, Sun, Moon } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const STATS = [
    { label: 'PENDING', key: 'assigned', color: Colors.warning, grad: 'gradPending', icon: Activity },
    { label: 'ACTIVE', key: 'in_progress', color: Colors.accent, grad: 'gradActive', icon: Zap },
    { label: 'SUCCESS', key: 'completed', color: Colors.success, grad: 'gradSuccess', icon: BarChart3 },
    { label: 'TOTAL', key: 'total', color: Colors.secondary, grad: 'gradTotal', icon: Users },
];

export default function AdminDashboard() {
    const { profile } = useAuth();
    const { colors, theme, toggleTheme, isDark } = useTheme();
    const { tasks, agents, isLoading, refreshData, createTask } = useAdminTasks();
    const [filter, setFilter] = useState('all');
    const [agentFilter, setAgentFilter] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const router = useRouter();

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
    }, []);

    const onRefresh = async () => {
        setRefreshing(true);
        await refreshData();
        setRefreshing(false);
    };

    const stats = {
        assigned: tasks.filter(t => t.status === 'assigned').length,
        in_progress: tasks.filter(t => t.status === 'in_progress').length,
        completed: tasks.filter(t => t.status === 'completed').length,
        total: tasks.length,
    };

    const filteredTasks = tasks.filter(t => {
        const matchesStatus = filter === 'all' || t.status === filter;
        const matchesAgent = !agentFilter || t.assigned_to === agentFilter;
        return matchesStatus && matchesAgent;
    });

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
            <LinearGradient colors={colors.gradPrimary as any} style={StyleSheet.absoluteFill} />

            <SafeAreaView style={styles.safe} edges={['top']}>
                <Animated.View style={[styles.content, { opacity: fadeAnim }]}>

                    {/* Master Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={[styles.headerLabel, { color: colors.accent }]}>OPERATIONS PORTAL</Text>
                            <Text style={[styles.headerTitle, { color: colors.text }]}>Global Overview</Text>
                        </View>
                        <View style={styles.topActions}>
                            <TouchableOpacity style={styles.iconBtn} onPress={toggleTheme}>
                                {isDark ? <Sun size={20} color={colors.textInverse} /> : <Moon size={20} color={colors.text} />}
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.profileBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                                <View style={[styles.avatarMini, { backgroundColor: colors.accent }]}>
                                    <Text style={styles.avatarText}>{profile?.name?.[0] || 'A'}</Text>
                                </View>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {/* Summary Metrics */}
                        <View style={styles.statsGrid}>
                            {STATS.map(s => (
                                <View key={s.key} style={[styles.statCard, { borderColor: 'rgba(255,255,255,0.1)' }]}>
                                    <LinearGradient
                                        colors={colors[s.grad as keyof typeof colors] as any}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={StyleSheet.absoluteFill}
                                    />
                                    {/* Glass Shine effect */}
                                    <LinearGradient
                                        colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0)'] as any}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.shine}
                                    />
                                    {/* Background Icon */}
                                    <View style={styles.bgIconWrapper}>
                                        <s.icon size={80} color="#FFF" opacity={0.15} />
                                    </View>
                                    <Text style={[styles.statVal, { color: '#FFF' }]}>{stats[s.key as keyof typeof stats]}</Text>
                                    <Text style={[styles.statLabel, { color: '#FFF', opacity: 0.9 }]}>{s.label}</Text>
                                </View>
                            ))}
                        </View>

                        {/* Activity Visualization */}
                        <View style={[styles.vizCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderColor: colors.border }]}>
                            <LinearGradient
                                colors={isDark ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)'] : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.05)'] as any}
                                style={styles.vizGlass}
                            />
                            <View style={styles.vizHeader}>
                                <Activity size={14} color={colors.accent} />
                                <Text style={[styles.vizTitle, { color: colors.textLight }]}>DEPLOYMENT DENSITY (LAST 14D)</Text>
                            </View>
                            <View style={styles.barGraph}>
                                {Array.from({ length: 14 }).map((_, i) => {
                                    const date = new Date();
                                    date.setDate(date.getDate() - (13 - i));
                                    const dayStr = date.toISOString().split('T')[0];
                                    const count = tasks.filter(t => t.created_at.startsWith(dayStr)).length;
                                    const maxCount = Math.max(...Array.from({ length: 14 }).map((_, j) => {
                                        const d = new Date();
                                        d.setDate(d.getDate() - (13 - j));
                                        return tasks.filter(t => t.created_at.startsWith(d.toISOString().split('T')[0])).length;
                                    }), 5);
                                    const height = Math.max((count / maxCount) * 100, 5);

                                    return (
                                        <View
                                            key={i}
                                            style={[
                                                styles.bar,
                                                {
                                                    height: `${height}%`,
                                                    backgroundColor: i === 13 ? colors.accent : (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)')
                                                }
                                            ]}
                                        />
                                    );
                                })}
                            </View>
                        </View>

                        {/* Filters Interface */}
                        <View style={styles.toolbar}>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toolbarContent}>
                                <TouchableOpacity
                                    style={[styles.filterChip, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)', borderColor: colors.border }, filter === 'all' && [styles.filterChipActive, { backgroundColor: colors.accent, borderColor: colors.accent }]]}
                                    onPress={() => setFilter('all')}
                                >
                                    <Filter size={14} color={filter === 'all' ? '#FFF' : colors.textMuted} />
                                    <Text style={[styles.filterText, { color: colors.textMuted }, filter === 'all' && styles.filterTextActive]}>ALL STATUS</Text>
                                </TouchableOpacity>

                                {['assigned', 'in_progress', 'completed'].map(s => (
                                    <TouchableOpacity
                                        key={s}
                                        style={[styles.filterChip, filter === s && styles.filterChipActive]}
                                        onPress={() => setFilter(s)}
                                    >
                                        <Text style={[styles.filterText, filter === s && styles.filterTextActive]}>
                                            {s.replace('_', ' ').toUpperCase()}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        {/* Agent Filter Row */}
                        <View style={styles.agentRow}>
                            <View style={styles.agentHeader}>
                                <Users size={14} color={Colors.textMuted} />
                                <Text style={styles.agentTitle}>FILTER BY OPERATIVE</Text>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.agentScroll}>
                                <TouchableOpacity
                                    style={[styles.agentChip, !agentFilter && styles.agentChipActive]}
                                    onPress={() => setAgentFilter(null)}
                                >
                                    <Text style={[styles.agentText, !agentFilter && styles.agentTextActive]}>GLOBAL</Text>
                                </TouchableOpacity>
                                {agents.map(a => (
                                    <TouchableOpacity
                                        key={a.id}
                                        style={[styles.agentChip, agentFilter === a.id && styles.agentChipActive]}
                                        onPress={() => setAgentFilter(a.id)}
                                    >
                                        <Text style={[styles.agentText, agentFilter === a.id && styles.agentTextActive]}>
                                            {a.name.split(' ')[0].toUpperCase()}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        {/* Task List */}
                        <View style={styles.listSection}>
                            {filteredTasks.map(task => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    showAgent
                                    onPress={() => router.push(`/(admin)/tasks/${task.id}`)}
                                />
                            ))}
                            {filteredTasks.length === 0 && (
                                <EmptyState
                                    icon={<BarChart3 size={48} color={colors.textLight} />}
                                    title="Zero Signal"
                                    subtitle="No mission profiles match current deployment filters."
                                />
                            )}
                        </View>
                    </ScrollView>
                </Animated.View>
            </SafeAreaView>

            {/* Premium FAB */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setShowCreate(true)}
                activeOpacity={0.9}
            >
                <LinearGradient colors={Colors.gradAccent as any} style={styles.fabGrad}>
                    <Plus size={28} color="#FFF" strokeWidth={3} />
                </LinearGradient>
            </TouchableOpacity>

            <CreateTaskModal
                visible={showCreate}
                agents={agents}
                onClose={() => setShowCreate(false)}
                onCreate={async (data) => { await createTask(data); }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    safe: {
        flex: 1,
    },
    content: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
    },
    topActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
    },
    iconBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    headerLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.accent,
        letterSpacing: 2,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '900',
        marginTop: 2,
    },
    profileBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarMini: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: Colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        fontSize: 14,
        fontWeight: '900',
        color: '#FFF',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: Spacing.xl,
        gap: Spacing.md,
        marginVertical: Spacing.lg,
    },
    statCard: {
        width: (width - Spacing.xl * 2 - Spacing.md) / 2,
        height: 100,
        borderRadius: Radius.xxl,
        padding: Spacing.lg,
        borderWidth: 1,
        overflow: 'hidden',
        justifyContent: 'center',
        ...Shadow.md,
    },
    shine: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '50%',
        transform: [{ skewY: '-10deg' }],
    },
    bgIconWrapper: {
        position: 'absolute',
        bottom: -20,
        right: -20,
    },
    statVal: {
        fontSize: 32,
        fontWeight: '900',
        textShadowColor: 'rgba(0,0,0,0.15)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.textMuted,
        letterSpacing: 1,
    },
    vizCard: {
        marginHorizontal: Spacing.xl,
        padding: Spacing.xl,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: Radius.xxl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        marginBottom: Spacing.xl,
        overflow: 'hidden',
    },
    vizGlass: {
        ...StyleSheet.absoluteFillObject,
    },
    vizHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: Spacing.xl,
    },
    vizTitle: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
    },
    barGraph: {
        flexDirection: 'row',
        height: 60,
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 4,
    },
    bar: {
        flex: 1,
        borderRadius: 2,
    },
    toolbar: {
        marginBottom: Spacing.md,
    },
    toolbarContent: {
        paddingHorizontal: Spacing.xl,
        gap: Spacing.sm,
    },
    filterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: Radius.lg,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    filterChipActive: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    filterText: {
        fontSize: 12,
        fontWeight: '900',
        color: Colors.textMuted,
        letterSpacing: 0.5,
    },
    filterTextActive: {
        color: '#FFF',
    },
    agentRow: {
        marginBottom: Spacing.xl,
    },
    agentHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
    },
    agentTitle: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
    },
    agentScroll: {
        paddingHorizontal: Spacing.xl,
        gap: Spacing.sm,
    },
    agentChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: Radius.md,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    agentChipActive: {
        borderColor: Colors.accent,
        backgroundColor: Colors.accent + '10',
    },
    agentText: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.textMuted,
    },
    agentTextActive: {
        color: Colors.accent,
    },
    listSection: {
        paddingBottom: 100,
    },
    fab: {
        position: 'absolute',
        bottom: 30,
        right: 30,
        width: 64,
        height: 64,
        borderRadius: 32,
        ...Shadow.accent,
    },
    fabGrad: {
        flex: 1,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
