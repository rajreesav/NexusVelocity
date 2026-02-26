import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    ActivityIndicator, KeyboardAvoidingView, Platform,
    ScrollView, Dimensions, Animated, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../src/services/supabase';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '../../src/theme';
import { Shield, Mail, Lock, Eye, EyeOff, ChevronLeft, Zap, ArrowRight } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function LoginScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const cardAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.timing(cardAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
        ]).start();
    }, []);

    const handleLogin = async () => {
        if (!email || !password) {
            setError('Please enter both email and password');
            return;
        }

        setLoading(true);
        setError(null);

        const { error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (authError) {
            setError(authError.message);
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <LinearGradient colors={Colors.gradPrimary} style={StyleSheet.absoluteFill} />

            {/* Background Glow */}
            <View style={[styles.glow, { top: height * 0.1, left: -50, backgroundColor: Colors.accent, opacity: 0.1 }]} />

            <SafeAreaView style={styles.safe}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboard}
                >
                    <ScrollView
                        contentContainerStyle={styles.scroll}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: cardAnim }] }}>
                            {/* Back Btn */}
                            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                                <ChevronLeft size={20} color={Colors.textInverse} />
                            </TouchableOpacity>

                            {/* Header */}
                            <View style={styles.header}>
                                <View style={styles.iconRing}>
                                    <View style={styles.iconInner}>
                                        <Shield size={32} color={Colors.accent} fill={Colors.accent + '20'} />
                                    </View>
                                </View>
                                <Text style={styles.title}>Welcome Back</Text>
                                <Text style={styles.subtitle}>Secure login to your field workspace</Text>
                            </View>

                            {/* Card Content */}
                            <View style={styles.card}>
                                <LinearGradient
                                    colors={['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.02)']}
                                    style={StyleSheet.absoluteFill}
                                />

                                {error && (
                                    <View style={styles.errorBox}>
                                        <Text style={styles.errorText}>{error}</Text>
                                    </View>
                                )}

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>EMAIL ADDRESS</Text>
                                    <View style={styles.inputWrapper}>
                                        <Mail size={18} color={Colors.textMuted} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="name@nexusvelocity.com"
                                            placeholderTextColor={Colors.textLight}
                                            value={email}
                                            onChangeText={setEmail}
                                            autoCapitalize="none"
                                            keyboardType="email-address"
                                        />
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>PASSPHRASE</Text>
                                    <View style={styles.inputWrapper}>
                                        <Lock size={18} color={Colors.textMuted} style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="••••••••"
                                            placeholderTextColor={Colors.textLight}
                                            value={password}
                                            onChangeText={setPassword}
                                            secureTextEntry={!showPassword}
                                        />
                                        <TouchableOpacity
                                            onPress={() => setShowPassword(!showPassword)}
                                            style={styles.eyeBtn}
                                        >
                                            {showPassword ? <EyeOff size={18} color={Colors.textMuted} /> : <Eye size={18} color={Colors.textMuted} />}
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <TouchableOpacity style={styles.forgotBtn}>
                                    <Text style={styles.forgotText}>Recovery Access?</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.loginBtn}
                                    onPress={handleLogin}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    <LinearGradient
                                        colors={Colors.gradAccent}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.loginBtnGrad}
                                    >
                                        {loading ? (
                                            <ActivityIndicator color="#FFF" />
                                        ) : (
                                            <>
                                                <Text style={styles.loginBtnText}>INITIALIZE SESSION</Text>
                                                <ArrowRight size={20} color="#FFF" />
                                            </>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.footer}>
                                <Text style={styles.footerText}>
                                    Protected by Nexus Encryption v4.02.BR
                                </Text>
                            </View>
                        </Animated.View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

const { height } = Dimensions.get('window');

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    glow: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
    },
    safe: {
        flex: 1,
    },
    keyboard: {
        flex: 1,
    },
    scroll: {
        flexGrow: 1,
        padding: Spacing.xl,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: Spacing.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    header: {
        alignItems: 'center',
        marginBottom: Spacing.xxl,
    },
    iconRing: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 1,
        borderColor: Colors.accent + '30',
        padding: 6,
        marginBottom: Spacing.lg,
    },
    iconInner: {
        flex: 1,
        borderRadius: 40,
        backgroundColor: Colors.accent + '10',
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: Colors.textInverse,
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 16,
        color: Colors.textMuted,
        marginTop: 4,
    },
    card: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: Radius.xxl,
        padding: Spacing.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        overflow: 'hidden',
    },
    errorBox: {
        backgroundColor: Colors.dangerBg,
        padding: Spacing.md,
        borderRadius: Radius.md,
        marginBottom: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.danger + '30',
    },
    errorText: {
        color: Colors.danger,
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
    },
    inputGroup: {
        marginBottom: Spacing.xl,
    },
    label: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.textLight,
        marginBottom: Spacing.sm,
        letterSpacing: 1.5,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.2)',
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
        height: 56,
    },
    inputIcon: {
        marginLeft: Spacing.md,
    },
    input: {
        flex: 1,
        color: Colors.textInverse,
        fontSize: 16,
        paddingHorizontal: Spacing.md,
    },
    eyeBtn: {
        padding: Spacing.md,
    },
    forgotBtn: {
        alignSelf: 'flex-end',
        marginBottom: Spacing.xl,
    },
    forgotText: {
        color: Colors.accent,
        fontSize: 14,
        fontWeight: '600',
    },
    loginBtn: {
        height: 60,
        borderRadius: Radius.lg,
        overflow: 'hidden',
        ...Shadow.accent,
    },
    loginBtnGrad: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.md,
    },
    loginBtnText: {
        color: '#FFF',
        fontSize: 15,
        fontWeight: '900',
        letterSpacing: 1,
    },
    footer: {
        alignItems: 'center',
        marginTop: Spacing.xxl,
    },
    footerText: {
        fontSize: 10,
        color: Colors.textLight,
        fontWeight: '700',
        letterSpacing: 1,
    },
});
