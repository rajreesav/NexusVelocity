import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Image, Alert, Linking, TextInput,
    Dimensions, Animated, StatusBar, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import { useTask } from '../../../src/hooks/useTasks';
import { pickImage, uploadTaskImage } from '../../../src/services/storage';
import { queueOfflineMedia, queueOfflineUpdate } from '../../../src/services/sync';
import { useTheme } from '../../../src/context/ThemeContext';
import { Colors, Spacing, Radius, Shadow, FontSize, FontWeight } from '../../../src/theme';
import { Task, TaskStatus } from '../../../src/types';
import StatusBadge from '../../../src/components/StatusBadge';
import {
    ChevronLeft, Camera, Image as ImageIcon, MapPin,
    Clock, Info, CheckCircle2, PlayCircle, MessageCircle,
    Calendar, ScanLine, ExternalLink, History
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

// Removed static STATUS_COLORS

export default function AgentTaskDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { colors, isDark } = useTheme();
    const { task, updates, media, isLoading, refreshTask, updateTaskStatus } = useTask(id!);

    const [note, setNote] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [activeTab, setActiveTab] = useState<'details' | 'audit'>('details');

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

    const handleStatusUpdate = async (newStatus: TaskStatus) => {
        if (isUpdating) return;
        setIsUpdating(true);
        console.log(`[AgentTaskDetail] Initiating status update to: ${newStatus}`);

        try {
            let location = null;
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status === 'granted') {
                    console.log('[AgentTaskDetail] Fetching location...');
                    // Add timeout to prevent hanging indefinitely
                    location = await Promise.race([
                        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
                        new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Location timeout')), 8000))
                    ]) as Location.LocationObject | null;
                } else {
                    console.warn('[AgentTaskDetail] Location permission denied');
                }
            } catch (locErr: any) {
                console.warn('[AgentTaskDetail] Location fetch failed or timed out:', locErr.message);
                // We proceed even if location fails
            }

            const updateData = {
                status: newStatus,
                note: note.trim() || `Status changed to ${newStatus.replace('_', ' ')}`,
                latitude: location?.coords.latitude,
                longitude: location?.coords.longitude,
            };

            const success = await updateTaskStatus(updateData);
            if (!success) {
                console.log('[AgentTaskDetail] Update failed, queueing offline');
                await queueOfflineUpdate(task.id, updateData);
                Alert.alert('Offline Mode', 'Update queued. It will sync automatically when you have signal.');
            } else {
                console.log('[AgentTaskDetail] Status updated successfully');
            }
            setNote('');
        } catch (err: any) {
            console.error('[AgentTaskDetail] Fatal update error:', err);
            Alert.alert('Status Error', `Could not update status: ${err.message || 'Unknown error'}`);
        } finally {
            setIsUpdating(false);
        }
    };

    const handleAddPhoto = async (type: 'before' | 'after') => {
        const result = await pickImage();
        if (!result) return;

        setIsUpdating(true);
        try {
            const fileName = `tasks/${task.id}/${Date.now()}_${type}.jpg`;
            try {
                await uploadTaskImage(task.id, type, result.base64!, result.mimeType);
                Alert.alert('Success', 'Photo uploaded successfully.');
            } catch (error) {
                await queueOfflineMedia(task.id, result.base64!, type, result.mimeType || 'image/jpeg');
                Alert.alert('Offline Mode', 'Photo queued for upload.');
            }
        } finally {
            setIsUpdating(false);
        }
    };

    const openInMaps = () => {
        if (!task.latitude || !task.longitude) return;
        const url = Platform.select({
            ios: `maps:0,0?q=${task.title}@${task.latitude},${task.longitude}`,
            android: `geo:0,0?q=${task.latitude},${task.longitude}(${task.title})`,
        });
        if (url) Linking.openURL(url);
    };

    const beforePhotos = media.filter(m => m.type === 'before');
    const afterPhotos = media.filter(m => m.type === 'after');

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
                            <Text style={[styles.headerLabel, { color: colors.textMuted }]}>MISSION PROFILE</Text>
                            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>{task.title}</Text>
                        </View>
                        <StatusBadge status={task.status as TaskStatus} size="sm" />
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

                        {/* Status Progress Tracker */}
                        <View style={[styles.progressCard, { borderColor: colors.border }]}>
                            <LinearGradient
                                colors={isDark ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)'] : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.05)'] as any}
                                style={StyleSheet.absoluteFill}
                            />
                            <View style={styles.progressHeader}>
                                <ScanLine size={14} color={colors.accent} />
                                <Text style={[styles.progressTitle, { color: colors.textLight }]}>DEPLOYMENT PIPELINE</Text>
                            </View>
                            <View style={styles.progressBarRow}>
                                {(['assigned', 'in_progress', 'completed'] as TaskStatus[]).map((s, idx) => {
                                    const states: TaskStatus[] = ['assigned', 'in_progress', 'completed'];
                                    const currentIdx = states.indexOf(task.status);
                                    const isDone = idx <= currentIdx;
                                    const isActive = idx === currentIdx;
                                    return (
                                        <React.Fragment key={s}>
                                            <View style={styles.stepCol}>
                                                <View
                                                    style={[
                                                        styles.stepDot,
                                                        isDone && {
                                                            backgroundColor: colors.status[s] as string,
                                                            borderColor: 'rgba(255,255,255,0.2)',
                                                        },
                                                    ]}
                                                >
                                                    {isDone && <CheckCircle2 size={12} color="#FFF" />}
                                                </View>
                                                <Text style={[styles.stepText, isActive && { color: Colors.textInverse, fontWeight: '800' }]}>
                                                    {s.replace('_', ' ').toUpperCase()}
                                                </Text>
                                            </View>
                                            {idx < 2 && (
                                                <View
                                                    style={[
                                                        styles.stepLine,
                                                        idx < currentIdx && { backgroundColor: colors.status[states[idx + 1]] as string },
                                                    ]}
                                                />
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </View>
                        </View>

                        {/* Detail Tabs */}
                        <View style={styles.tabRow}>
                            <TouchableOpacity onPress={() => setActiveTab('details')} style={[styles.tab, activeTab === 'details' && { borderBottomColor: colors.accent }]}>
                                <Info size={16} color={activeTab === 'details' ? colors.accent : colors.textMuted} />
                                <Text style={[styles.tabText, { color: activeTab === 'details' ? colors.accent : colors.textMuted }]}>MISSION INTEL</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setActiveTab('audit')} style={[styles.tab, activeTab === 'audit' && { borderBottomColor: colors.accent }]}>
                                <History size={16} color={activeTab === 'audit' ? colors.accent : colors.textMuted} />
                                <Text style={[styles.tabText, { color: activeTab === 'audit' ? colors.accent : colors.textMuted }]}>AUDIT LOG</Text>
                            </TouchableOpacity>
                        </View>

                        {activeTab === 'details' ? (
                            <View>
                                {/* Info Cluster */}
                                <View style={styles.infoCluster}>
                                    <View style={styles.infoRow}>
                                        <View style={styles.infoItem}>
                                            <Clock size={14} color={colors.textMuted} />
                                            <Text style={[styles.infoVal, { color: colors.textLight }]}>{new Date(task.created_at).toLocaleDateString()}</Text>
                                        </View>
                                        <View style={styles.infoItem}>
                                            <Calendar size={14} color={colors.textMuted} />
                                            <Text style={[styles.infoVal, { color: colors.textLight }]}>DEPLOYED</Text>
                                        </View>
                                    </View>
                                    <Text style={[styles.clusterLabel, { color: colors.accent }]}>CLIENT ENTITY</Text>
                                    <Text style={[styles.clientName, { color: colors.text }]}>{task.client_name || 'Individual Operator'}</Text>
                                    <Text style={[styles.clusterLabel, { color: colors.accent }]}>MISSION OBJECTIVE</Text>
                                    <Text style={[styles.description, { color: colors.textMuted }]}>{task.description || 'No detailed brief provided for this mission sector.'}</Text>
                                </View>

                                {/* Location Section */}
                                {task.latitude && (
                                    <View style={[styles.mapCard, { borderColor: colors.border }]}>
                                        <View style={[styles.mapHeader, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }]}>
                                            <View style={styles.mapTitleRow}>
                                                <MapPin size={14} color={colors.danger} />
                                                <Text style={[styles.mapTitle, { color: colors.textLight }]}>FIELD COORDINATES</Text>
                                            </View>
                                            <TouchableOpacity onPress={openInMaps} style={styles.mapAction}>
                                                <ExternalLink size={14} color={colors.accent} />
                                                <Text style={[styles.mapActionText, { color: colors.accent }]}>EXTERNAL MAPS</Text>
                                            </TouchableOpacity>
                                        </View>
                                        <View style={[styles.mapWrap, { backgroundColor: colors.primaryDark }]}>
                                            <WebView
                                                style={styles.map}
                                                source={{ html: `<iframe width="100%" height="100%" frameborder="0" style="border:0" src="https://www.google.com/maps/embed/v1/place?key=${process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || 'PLACEHOLDER'}&q=${task.latitude},${task.longitude}" allowfullscreen></iframe>` }}
                                            />
                                            <LinearGradient colors={['transparent', isDark ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.2)'] as any} style={styles.mapOverlay} />
                                        </View>
                                    </View>
                                )}

                                {/* Photo Evidence Section */}
                                <View style={styles.section}>
                                    <View style={styles.sectionHeader}>
                                        <Text style={[styles.sectionTitle, { color: colors.text }]}>PHOTO EVIDENCE</Text>
                                        <View style={[styles.sectionLine, { backgroundColor: colors.border }]} />
                                    </View>

                                    {/* Before Photos */}
                                    <View style={styles.mediaBox}>
                                        <View style={styles.mediaHeader}>
                                            <Text style={[styles.mediaTitle, { color: colors.textMuted }]}>PRE-DEPLOYMENT (BEFORE)</Text>
                                            <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.accent }]} onPress={() => handleAddPhoto('before')}>
                                                <Camera size={14} color="#FFF" />
                                            </TouchableOpacity>
                                        </View>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageScroll}>
                                            {beforePhotos.map(p => (
                                                <Image key={p.id} source={{ uri: p.image_url }} style={[styles.evidenceImage, { borderColor: colors.border }]} />
                                            ))}
                                            {beforePhotos.length === 0 && (
                                                <View style={[styles.emptyImg, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderColor: colors.border }]}>
                                                    <ImageIcon size={24} color={colors.textLight} />
                                                    <Text style={[styles.emptyImgText, { color: colors.textLight }]}>NO DATA</Text>
                                                </View>
                                            )}
                                        </ScrollView>
                                    </View>

                                    {/* After Photos */}
                                    <View style={styles.mediaBox}>
                                        <View style={styles.mediaHeader}>
                                            <Text style={[styles.mediaTitle, { color: colors.textMuted }]}>POST-DEPLOYMENT (AFTER)</Text>
                                            <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.success }]} onPress={() => handleAddPhoto('after')}>
                                                <Camera size={14} color="#FFF" />
                                            </TouchableOpacity>
                                        </View>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageScroll}>
                                            {afterPhotos.map(p => (
                                                <Image key={p.id} source={{ uri: p.image_url }} style={[styles.evidenceImage, { borderColor: colors.border }]} />
                                            ))}
                                            {afterPhotos.length === 0 && (
                                                <View style={[styles.emptyImg, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderColor: colors.border }]}>
                                                    <ImageIcon size={24} color={colors.textLight} />
                                                    <Text style={[styles.emptyImgText, { color: colors.textLight }]}>NO DATA</Text>
                                                </View>
                                            )}
                                        </ScrollView>
                                    </View>
                                </View>
                            </View>
                        ) : (
                            /* Audit Timeline */
                            <View style={styles.timelineSection}>
                                {updates.map((update, i) => (
                                    <View key={update.id} style={styles.timelineItem}>
                                        <View style={styles.timelineSidebar}>
                                            <View
                                                style={[
                                                    styles.timelineDot,
                                                    {
                                                        backgroundColor: colors.status[update.status as keyof typeof colors.status] || colors.accent,
                                                        borderColor: isDark ? '#000' : '#FFF'
                                                    },
                                                ]}
                                            />
                                            {i < updates.length - 1 && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
                                        </View>
                                        <View style={[styles.timelineCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', borderColor: colors.border }]}>
                                            <LinearGradient
                                                colors={isDark ? ['rgba(255,255,255,0.04)', 'rgba(255,255,255,0.01)'] : ['rgba(0,0,0,0.01)', 'rgba(0,0,0,0.03)'] as any}
                                                style={StyleSheet.absoluteFill}
                                            />
                                            <View style={styles.timelineHeader}>
                                                <Text style={[styles.timelineStatus, { color: colors.accent }]}>{update.status.toUpperCase()}</Text>
                                                <Text style={[styles.timelineTime, { color: colors.textLight }]}>
                                                    {new Date(update.created_at).toLocaleTimeString([], {
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </Text>
                                            </View>
                                            <Text style={[styles.timelineNote, { color: colors.textMuted }]}>{update.note}</Text>
                                            {update.latitude && (
                                                <View style={styles.timelineGeo}>
                                                    <MapPin size={10} color={colors.textMuted} />
                                                    <Text style={[styles.geoText, { color: colors.textLight }]}>
                                                        STAMPED: {update.latitude.toFixed(4)}, {update.longitude?.toFixed(4)}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                ))}
                            </View>
                        )}

                        <View style={{ height: 120 }} />
                    </ScrollView>

                    {/* Action Panel */}
                    <View style={styles.actionPanel}>
                        <LinearGradient colors={['transparent', colors.primaryDark] as any} style={styles.panelShadow} />
                        <View style={[styles.noteInputRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                            <View style={styles.inputIconBox}><MessageCircle size={18} color={colors.textMuted} /></View>
                            <TextInput
                                style={[styles.noteInput, { color: colors.text }]}
                                placeholder="Add deployment log entry..."
                                placeholderTextColor={colors.textLight}
                                value={note}
                                onChangeText={setNote}
                            />
                        </View>
                        <View style={styles.btnRow}>
                            {task.status === 'assigned' && (
                                <TouchableOpacity style={styles.primaryBtn} onPress={() => handleStatusUpdate('in_progress')} disabled={isUpdating}>
                                    <LinearGradient colors={colors.gradAccent as any} style={styles.btnContent}>
                                        {isUpdating ? (
                                            <ActivityIndicator color="#FFF" />
                                        ) : (
                                            <>
                                                <PlayCircle size={20} color="#FFF" />
                                                <Text style={styles.btnText}>INITIALIZE MISSION</Text>
                                            </>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            )}
                            {task.status === 'in_progress' && (
                                <TouchableOpacity style={[styles.primaryBtn, { shadowColor: colors.success }]} onPress={() => handleStatusUpdate('completed')} disabled={isUpdating}>
                                    <LinearGradient colors={colors.gradEmerald as any} style={styles.btnContent}>
                                        {isUpdating ? (
                                            <ActivityIndicator color="#FFF" />
                                        ) : (
                                            <>
                                                <CheckCircle2 size={20} color="#FFF" />
                                                <Text style={styles.btnText}>FINALIZE MISSION</Text>
                                            </>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                </Animated.View>
            </SafeAreaView>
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
    headerLabel: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1.5 },
    headerTitle: { fontSize: 20, fontWeight: '900', color: Colors.textInverse },
    scroll: { paddingBottom: Spacing.xl },

    // Progress Card
    progressCard: {
        marginHorizontal: Spacing.xl,
        padding: Spacing.xl,
        borderRadius: Radius.xxl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        overflow: 'hidden',
        marginBottom: Spacing.xl,
    },
    progressHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.xl },
    progressTitle: { fontSize: 10, fontWeight: '900', color: Colors.textLight, letterSpacing: 1.5 },
    progressBarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    stepCol: { alignItems: 'center', gap: 8, width: 60 },
    stepDot: {
        width: 24, height: 24, borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center', justifyContent: 'center'
    },
    stepLine: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.05)', marginHorizontal: -15, marginTop: -15 },
    stepText: { fontSize: 8, fontWeight: '700', color: Colors.textMuted, textAlign: 'center' },

    // Tabs
    tabRow: { flexDirection: 'row', paddingHorizontal: Spacing.xl, gap: Spacing.lg, marginBottom: Spacing.xl },
    tab: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 8 },
    tabActive: { borderBottomWidth: 2, borderBottomColor: Colors.accent },
    tabText: { fontSize: 12, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1 },
    tabTextActive: { color: Colors.accent },

    // Details Elements
    infoCluster: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl },
    infoRow: { flexDirection: 'row', gap: Spacing.xl, marginBottom: Spacing.xl },
    infoItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    infoVal: { fontSize: 12, fontWeight: '700', color: Colors.textLight },
    clusterLabel: { fontSize: 10, fontWeight: '800', color: Colors.accent, letterSpacing: 1.5, marginBottom: 6 },
    clientName: { fontSize: 24, fontWeight: '900', color: Colors.textInverse, marginBottom: Spacing.lg },
    description: { fontSize: 15, color: Colors.textMuted, lineHeight: 22 },

    // Map Card
    mapCard: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl, borderRadius: Radius.xxl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    mapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, backgroundColor: 'rgba(255,255,255,0.03)' },
    mapTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    mapTitle: { fontSize: 10, fontWeight: '900', color: Colors.textLight, letterSpacing: 1 },
    mapAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    mapActionText: { fontSize: 10, fontWeight: '900', color: Colors.accent },
    mapWrap: { height: 160, backgroundColor: Colors.primaryDark },
    map: { flex: 1, opacity: 0.8 },
    mapOverlay: { ...StyleSheet.absoluteFillObject },

    // Media
    section: { paddingHorizontal: Spacing.xl },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.xl },
    sectionTitle: { fontSize: 12, fontWeight: '900', color: Colors.textInverse, letterSpacing: 1.5 },
    sectionLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
    mediaBox: { marginBottom: Spacing.xl },
    mediaHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
    mediaTitle: { fontSize: 10, fontWeight: '800', color: Colors.textMuted, letterSpacing: 1 },
    addBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center', ...Shadow.accent },
    imageScroll: { gap: Spacing.md },
    evidenceImage: { width: 140, height: 180, borderRadius: Radius.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    emptyImg: { width: 140, height: 180, borderRadius: Radius.lg, backgroundColor: 'rgba(255,255,255,0.02)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', gap: 12 },
    emptyImgText: { fontSize: 10, fontWeight: '800', color: Colors.textLight, letterSpacing: 2 },

    // Timeline
    timelineSection: { paddingHorizontal: Spacing.xl },
    timelineItem: { flexDirection: 'row', gap: Spacing.lg, marginBottom: Spacing.md },
    timelineSidebar: { alignItems: 'center', width: 16 },
    timelineDot: { width: 12, height: 12, borderRadius: 6, zIndex: 1, borderWidth: 2, borderColor: '#000' },
    timelineLine: { width: 2, flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: -4 },
    timelineCard: { flex: 1, padding: Spacing.lg, borderRadius: Radius.xl, backgroundColor: 'rgba(255,255,255,0.02)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
    timelineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    timelineStatus: { fontSize: 10, fontWeight: '900', color: Colors.accent, letterSpacing: 1 },
    timelineTime: { fontSize: 10, color: Colors.textLight },
    timelineNote: { fontSize: 14, color: Colors.textMuted, lineHeight: 20 },
    timelineGeo: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
    geoText: { fontSize: 9, fontWeight: '700', color: Colors.textLight },

    // Action Panel
    actionPanel: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: Spacing.xl, paddingTop: Spacing.md },
    panelShadow: { ...StyleSheet.absoluteFillObject, marginTop: -40 },
    noteInputRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: Radius.xl, borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        height: 56, marginBottom: Spacing.md,
        paddingHorizontal: Spacing.md
    },
    inputIconBox: { marginRight: Spacing.sm },
    noteInput: { flex: 1, color: Colors.textInverse, fontSize: 15 },
    btnRow: { flexDirection: 'row', gap: Spacing.md },
    primaryBtn: { flex: 1, height: 60, borderRadius: Radius.lg, overflow: 'hidden', ...Shadow.accent },
    btnContent: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
    btnText: { color: '#FFF', fontSize: 15, fontWeight: '900', letterSpacing: 1.5 },
});
