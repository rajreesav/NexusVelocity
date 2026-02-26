import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Image, Alert, Modal, Dimensions, Animated, StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAdminTasks } from '../../../src/hooks/useAdminTasks';
import { useTask } from '../../../src/hooks/useTasks';
import { useTheme } from '../../../src/context/ThemeContext';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '../../../src/theme';
import { TaskStatus } from '../../../src/types';
import StatusBadge from '../../../src/components/StatusBadge';
import {
    ChevronLeft, User, Calendar, MapPin, Trash2,
    Users, X, Check, Clock, Info, Shield, ScanLine, Maximize2
} from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

// Removed static STATUS_COLORS

export default function AdminTaskDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { agents, assignTask, deleteTask } = useAdminTasks();
    const { task, updates, media, isLoading } = useTask(id!);

    const [showReassign, setShowReassign] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    }, []);

    if (isLoading || !task) {
        return (
            <View style={[styles.container, styles.center]}>
                <LinearGradient colors={colors.gradPrimary as any} style={StyleSheet.absoluteFill} />
                <ActivityIndicator size="large" color={colors.accent} />
            </View>
        );
    }

    const handleReassign = async (agentId: string) => {
        const success = await assignTask(task.id, agentId);
        if (success) {
            setShowReassign(false);
            Alert.alert('Success', 'Mission reassigned to new operative.');
        }
    };

    const handleDelete = () => {
        Alert.alert(
            'Terminate Mission',
            'Are you sure you want to permanently delete this mission profile? This action is irreversible.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Terminate',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteTask(task.id);
                        router.back();
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
            <LinearGradient colors={colors.gradPrimary as any} style={StyleSheet.absoluteFill} />

            <SafeAreaView style={styles.safe} edges={['top']}>
                <Animated.View style={[styles.content, { opacity: fadeAnim }]}>

                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                            <ChevronLeft size={20} color={colors.text} />
                        </TouchableOpacity>
                        <View style={styles.headerTitleWrap}>
                            <Text style={[styles.headerLabel, { color: colors.accent }]}>MISSION INVESTIGATION</Text>
                            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>{task.title}</Text>
                        </View>
                        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
                            <Trash2 size={20} color={Colors.danger} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

                        {/* Status Summary Card */}
                        <View style={[styles.masterCard, { borderColor: colors.border }]}>
                            <LinearGradient colors={isDark ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)'] : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.05)'] as any} style={StyleSheet.absoluteFill} />
                            <View style={styles.masterRow}>
                                <View>
                                    <Text style={[styles.masterLabel, { color: colors.textLight }]}>CURRENT STATUS</Text>
                                    <StatusBadge status={task.status as TaskStatus} size="lg" />
                                </View>
                                <View style={styles.masterIcon}>
                                    <Shield size={32} color={Colors.accent} opacity={0.5} />
                                </View>
                            </View>
                        </View>

                        {/* Operative Assignment */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Users size={16} color={Colors.accent} />
                                <Text style={styles.sectionTitle}>ASSIGNED OPERATIVE</Text>
                            </View>
                            <TouchableOpacity
                                style={styles.agentCard}
                                onPress={() => setShowReassign(true)}
                                activeOpacity={0.8}
                            >
                                <LinearGradient colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)'] as any} style={StyleSheet.absoluteFill} />
                                <View style={styles.agentAvatar}>
                                    <Text style={styles.agentAvatarText}>{task.agent?.name?.[0] || '?'}</Text>
                                </View>
                                <View style={styles.agentInfo}>
                                    <Text style={[styles.agentName, { color: colors.text }]}>{task.agent?.name || 'Unassigned'}</Text>
                                    <Text style={[styles.agentEmail, { color: colors.textMuted }]}>{task.agent?.email || 'Awaiting deployment...'}</Text>
                                </View>
                                <View style={[styles.reassignBadge, { backgroundColor: isDark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.05)', borderColor: colors.accent + '30' }]}>
                                    <Text style={[styles.reassignText, { color: colors.accent }]}>REASSIGN</Text>
                                </View>
                            </TouchableOpacity>
                        </View>

                        {/* Mission Intel */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Info size={16} color={Colors.accent} />
                                <Text style={styles.sectionTitle}>MISSION INTELLIGENCE</Text>
                            </View>
                            <View style={styles.intelGrid}>
                                <View style={styles.intelItem}>
                                    <Text style={styles.intelLabel}>CLIENT</Text>
                                    <Text style={styles.intelVal} numberOfLines={1}>{task.client_name || 'Classified'}</Text>
                                </View>
                                <View style={styles.intelItem}>
                                    <Text style={styles.intelLabel}>DEPLOYED</Text>
                                    <Text style={styles.intelVal}>{new Date(task.created_at).toLocaleDateString()}</Text>
                                </View>
                            </View>
                            <Text style={styles.intelLabel}>OBJECTIVE BRIEF</Text>
                            <Text style={styles.description}>{task.description || 'No detailed mission parameters recorded.'}</Text>
                        </View>

                        {/* Media Evidence */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <ScanLine size={16} color={Colors.accent} />
                                <Text style={styles.sectionTitle}>VISUAL EVIDENCE</Text>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mediaScroll}>
                                {media.map(m => (
                                    <TouchableOpacity key={m.id} onPress={() => setSelectedImage(m.image_url)} activeOpacity={0.9}>
                                        <Image source={{ uri: m.image_url }} style={styles.evidenceImage} />
                                        <View style={[styles.imageTypeBadge, { backgroundColor: m.type === 'before' ? Colors.warning : Colors.success }]}>
                                            <Text style={styles.imageTypeText}>{m.type.toUpperCase()}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                                {media.length === 0 && (
                                    <View style={styles.emptyMedia}>
                                        <Text style={styles.emptyText}>NO VISUAL DATA RECORDED</Text>
                                    </View>
                                )}
                            </ScrollView>
                        </View>

                        {/* Audit Log */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Clock size={16} color={Colors.accent} />
                                <Text style={styles.sectionTitle}>OPERATIONAL AUDIT LOG</Text>
                            </View>
                            <View style={styles.timeline}>
                                {updates.map((u, i) => (
                                    <View key={u.id} style={styles.timelineItem}>
                                        <View style={styles.timelinePoint}>
                                            <View style={[styles.timelineDot, { backgroundColor: colors.status[u.status as keyof typeof colors.status] || colors.accent, borderColor: isDark ? '#000' : '#FFF' }]} />
                                            {i < updates.length - 1 && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
                                        </View>
                                        <View style={[styles.timelineCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderColor: colors.border }]}>
                                            <LinearGradient colors={isDark ? ['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)'] : ['rgba(0,0,0,0.01)', 'rgba(0,0,0,0.03)'] as any} style={StyleSheet.absoluteFill} />
                                            <View style={styles.timelineHeader}>
                                                <Text style={[styles.timelineStatus, { color: colors.accent }]}>{u.status.toUpperCase()}</Text>
                                                <Text style={[styles.timelineDate, { color: colors.textLight }]}>{new Date(u.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
                                            </View>
                                            <Text style={[styles.timelineNote, { color: colors.textMuted }]}>{u.note}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        </View>

                        <View style={{ height: 40 }} />
                    </ScrollView>
                </Animated.View>
            </SafeAreaView>

            {/* Reassign Modal */}
            <Modal visible={showReassign} transparent animationType="slide">
                <View style={styles.modalBg}>
                    <View style={styles.modalContent}>
                        <LinearGradient colors={Colors.gradPrimary as any} style={StyleSheet.absoluteFill} />
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Redeploy Operative</Text>
                            <TouchableOpacity onPress={() => setShowReassign(false)} style={styles.closeBtn}>
                                <X size={20} color={Colors.textInverse} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.agentList}>
                            {agents.map(a => (
                                <TouchableOpacity
                                    key={a.id}
                                    style={[styles.agentSelectCard, a.id === task.assigned_to && styles.agentSelected]}
                                    onPress={() => handleReassign(a.id)}
                                >
                                    <View style={styles.agentAvatarSmall}><Text style={styles.agentAvatarText}>{a.name[0]}</Text></View>
                                    <Text style={styles.agentNameSmall}>{a.name}</Text>
                                    {a.id === task.assigned_to && <Check size={18} color={Colors.accent} />}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Fullscreen Viewer */}
            {selectedImage && (
                <View style={styles.viewer}>
                    <TouchableOpacity style={styles.viewerClose} onPress={() => setSelectedImage(null)}>
                        <X size={24} color="#FFF" />
                    </TouchableOpacity>
                    <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { justifyContent: 'center', alignItems: 'center' },
    safe: { flex: 1 },
    content: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
        gap: Spacing.md,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    headerTitleWrap: { flex: 1 },
    headerLabel: { fontSize: 10, fontWeight: '800', color: Colors.accent, letterSpacing: 2 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: Colors.textInverse },
    deleteBtn: { padding: 10 },
    scroll: { paddingBottom: Spacing.xl },

    masterCard: {
        marginHorizontal: Spacing.xl,
        padding: Spacing.xl,
        borderRadius: Radius.xxl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        overflow: 'hidden',
        marginBottom: Spacing.xl,
    },
    masterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    masterLabel: { fontSize: 10, fontWeight: '900', color: Colors.textLight, letterSpacing: 2, marginBottom: 8 },
    masterIcon: { padding: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.05)' },

    section: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl * 1.5 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: Spacing.xl },
    sectionTitle: { fontSize: 10, fontWeight: '900', color: Colors.textLight, letterSpacing: 2 },

    agentCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: Spacing.lg,
        borderRadius: Radius.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        backgroundColor: 'rgba(255,255,255,0.02)',
        overflow: 'hidden',
    },
    agentAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
    agentAvatarText: { color: '#FFF', fontWeight: '900', fontSize: 18 },
    agentInfo: { flex: 1, marginLeft: Spacing.lg },
    agentName: { fontSize: 18, fontWeight: '800', color: Colors.textInverse },
    agentEmail: { fontSize: 12, color: Colors.textMuted },
    reassignBadge: { backgroundColor: 'rgba(59,130,246,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: Colors.accent + '30' },
    reassignText: { fontSize: 10, fontWeight: '900', color: Colors.accent },

    intelGrid: { flexDirection: 'row', gap: Spacing.xl, marginBottom: Spacing.lg },
    intelItem: { flex: 1 },
    intelLabel: { fontSize: 10, fontWeight: '900', color: Colors.accent, letterSpacing: 1.5, marginBottom: 4 },
    intelVal: { fontSize: 16, fontWeight: '800', color: Colors.textInverse },
    description: { fontSize: 15, color: Colors.textMuted, lineHeight: 22 },

    mediaScroll: { gap: Spacing.md },
    evidenceImage: { width: 140, height: 180, borderRadius: Radius.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    imageTypeBadge: { position: 'absolute', bottom: 8, left: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    imageTypeText: { fontSize: 8, fontWeight: '900', color: '#FFF' },
    emptyMedia: { width: width - Spacing.xl * 2, height: 100, backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: Radius.xl, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.1)' },
    emptyText: { fontSize: 10, fontWeight: '900', color: Colors.textLight, letterSpacing: 1 },

    timeline: { paddingLeft: 8 },
    timelineItem: { flexDirection: 'row', gap: Spacing.xl, marginBottom: Spacing.lg },
    timelinePoint: { alignItems: 'center', width: 12 },
    timelineDot: { width: 10, height: 10, borderRadius: 5, zIndex: 1, borderWidth: 2, borderColor: '#000' },
    timelineLine: { width: 2, flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: -4 },
    timelineCard: { flex: 1, padding: Spacing.lg, borderRadius: Radius.xl, backgroundColor: 'rgba(255,255,255,0.02)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
    timelineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
    timelineStatus: { fontSize: 10, fontWeight: '900', color: Colors.accent, letterSpacing: 1 },
    timelineDate: { fontSize: 10, color: Colors.textLight },
    timelineNote: { fontSize: 14, color: Colors.textMuted, lineHeight: 20 },

    modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
    modalContent: { height: height * 0.7, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.xl, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
    modalTitle: { fontSize: 20, fontWeight: '900', color: Colors.textInverse },
    closeBtn: { padding: 4 },
    agentList: { padding: Spacing.xl, gap: Spacing.md },
    agentSelectCard: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: Radius.xl, gap: Spacing.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    agentSelected: { borderColor: Colors.accent, backgroundColor: Colors.accent + '10' },
    agentAvatarSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center' },
    agentNameSmall: { flex: 1, fontSize: 16, fontWeight: '700', color: Colors.textInverse },

    viewer: { ...StyleSheet.absoluteFillObject, backgroundColor: '#000', zIndex: 1000 },
    viewerClose: { position: 'absolute', top: 60, right: 30, zIndex: 1001, padding: 10 },
    fullImage: { flex: 1 },
});
