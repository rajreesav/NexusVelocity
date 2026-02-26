import React, { useState } from 'react';
import {
    View, Text, StyleSheet, Modal, TextInput,
    TouchableOpacity, ScrollView, Animated, Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { Colors, Spacing, Radius, Shadow, FontSize } from '../theme';
import { Profile } from '../types';
import { X, User, Briefcase, FileText, Send } from 'lucide-react-native';

const { height } = Dimensions.get('window');

interface CreateTaskModalProps {
    visible: boolean;
    agents: Profile[];
    onClose: () => void;
    onCreate: (data: {
        title: string;
        description: string;
        client_name: string;
        assigned_to: string;
    }) => Promise<void>;
}

export default function CreateTaskModal({ visible, agents, onClose, onCreate }: CreateTaskModalProps) {
    const { colors, isDark } = useTheme();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [clientName, setClientName] = useState('');
    const [assignedTo, setAssignedTo] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleCreate = async () => {
        if (!title || !assignedTo) return;
        setIsSubmitting(true);
        try {
            await onCreate({
                title,
                description,
                client_name: clientName,
                assigned_to: assignedTo,
            });
            setTitle('');
            setDescription('');
            setClientName('');
            setAssignedTo('');
            onClose();
        } catch (error) {
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <BlurView intensity={isDark ? 20 : 40} style={StyleSheet.absoluteFill} />
                <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />

                <View style={[styles.content, { borderColor: colors.border }]}>
                    <LinearGradient
                        colors={colors.gradPrimary as any}
                        style={StyleSheet.absoluteFill}
                    />

                    <View style={[styles.header, { borderBottomColor: colors.border }]}>
                        <View>
                            <Text style={[styles.headerLabel, { color: colors.accent }]}>NEW MISSION</Text>
                            <Text style={[styles.headerTitle, { color: colors.text }]}>Deploy Operative</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}>
                            <X size={20} color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                        <View style={styles.inputGroup}>
                            <Text style={[styles.label, { color: colors.textMuted }]}>MISSION TITLE</Text>
                            <View style={[styles.inputWrapper, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                                <Briefcase size={16} color={colors.accent} />
                                <TextInput
                                    style={[styles.input, { color: colors.text }]}
                                    placeholder="Enter mission objective..."
                                    placeholderTextColor={colors.textLight}
                                    value={title}
                                    onChangeText={setTitle}
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.label, { color: colors.textMuted }]}>CLIENT ENTITY</Text>
                            <View style={[styles.inputWrapper, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                                <User size={16} color={colors.accent} />
                                <TextInput
                                    style={[styles.input, { color: colors.text }]}
                                    placeholder="Entity requesting support..."
                                    placeholderTextColor={colors.textLight}
                                    value={clientName}
                                    onChangeText={setClientName}
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={[styles.label, { color: colors.textMuted }]}>MISSION BRIEF</Text>
                            <View style={[styles.inputWrapper, { height: 100, alignItems: 'flex-start', paddingTop: 12, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderColor: colors.border }]}>
                                <FileText size={16} color={colors.accent} style={{ marginTop: 2 }} />
                                <TextInput
                                    style={[styles.input, { height: '100%', color: colors.text }]}
                                    placeholder="Detailed mission parameters..."
                                    placeholderTextColor={colors.textLight}
                                    value={description}
                                    multiline
                                    onChangeText={setDescription}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>ASSIGN OPERATIVE</Text>
                            <View style={styles.agentGrid}>
                                {agents.map(a => (
                                    <TouchableOpacity
                                        key={a.id}
                                        style={[
                                            styles.agentChip,
                                            { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)', borderColor: colors.border },
                                            assignedTo === a.id && { backgroundColor: colors.accent, borderColor: colors.accent }
                                        ]}
                                        onPress={() => setAssignedTo(a.id)}
                                    >
                                        <View style={[styles.agentAvatar, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }, assignedTo === a.id && { backgroundColor: '#FFF' }]}>
                                            <Text style={[styles.agentAvatarText, assignedTo === a.id && { color: colors.accent }]}>{a.name[0]}</Text>
                                        </View>
                                        <Text style={[styles.agentChipText, { color: colors.textMuted }, assignedTo === a.id && { color: '#FFF' }]}>
                                            {a.name.split(' ')[0]}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </ScrollView>

                    <View style={[styles.footer, { backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.02)', borderTopColor: colors.border }]}>
                        <TouchableOpacity
                            style={[styles.createBtn, (!title || !assignedTo || isSubmitting) && styles.createBtnDisabled, { shadowColor: colors.accent }]}
                            onPress={handleCreate}
                            disabled={!title || !assignedTo || isSubmitting}
                        >
                            <LinearGradient
                                colors={colors.gradAccent as any}
                                style={styles.createBtnGrad}
                            >
                                <Send size={18} color="#FFF" />
                                <Text style={styles.createBtnText}>
                                    {isSubmitting ? 'DEPLOYING...' : 'INITIALIZE MISSION'}
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    content: {
        height: height * 0.85,
        borderTopLeftRadius: Radius.xxl,
        borderTopRightRadius: Radius.xxl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: Spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    headerLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.accent,
        letterSpacing: 2,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.textInverse,
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    scroll: {
        padding: Spacing.xl,
    },
    inputGroup: {
        marginBottom: Spacing.xl,
    },
    label: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textMuted,
        letterSpacing: 1.5,
        marginBottom: Spacing.sm,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: Radius.lg,
        paddingHorizontal: Spacing.md,
        height: 56,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    input: {
        flex: 1,
        marginLeft: Spacing.sm,
        color: Colors.textInverse,
        fontSize: 16,
    },
    agentGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
    },
    agentChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
        gap: 8,
    },
    agentChipActive: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    agentAvatar: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    agentAvatarText: {
        fontSize: 10,
        fontWeight: '900',
        color: '#FFF',
    },
    agentChipText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textMuted,
    },
    agentChipTextActive: {
        color: '#FFF',
    },
    footer: {
        padding: Spacing.xl,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.05)',
    },
    createBtn: {
        height: 60,
        borderRadius: Radius.lg,
        overflow: 'hidden',
        ...Shadow.accent,
    },
    createBtnGrad: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    createBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1.5,
    },
    createBtnDisabled: {
        opacity: 0.5,
    },
});
