import React, { useState, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet, Dimensions, FlatList,
    TouchableOpacity, Animated, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '../../src/theme';
import { Shield, Smartphone, Globe, Cloud, Zap, Target, BarChart3, Lock } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

const slides = [
    {
        id: '1',
        title: 'Command & Control',
        description: 'Elite field service management for production-critical operations.',
        icon: <Zap size={80} color={Colors.accent} strokeWidth={1.5} />,
        accent: Colors.accent,
    },
    {
        id: '2',
        title: 'Real-time Intelligence',
        description: 'Live updates from the field with GPS geotagging and instant sync.',
        icon: <Target size={80} color={Colors.secondary} strokeWidth={1.5} />,
        accent: Colors.secondary,
    },
    {
        id: '3',
        title: 'Offline Excellence',
        description: 'Capture photo proof and updates even without signal. Auto-sync on reconnect.',
        icon: <Cloud size={80} color={Colors.success} strokeWidth={1.5} />,
        accent: Colors.success,
    },
    {
        id: '4',
        title: 'Secure Operations',
        description: 'B2B enterprise security for all your field service data.',
        icon: <Lock size={80} color={Colors.info} strokeWidth={1.5} />,
        accent: Colors.info,
    },
];

export default function WelcomeScreen() {
    const router = useRouter();
    const [activeIndex, setActiveIndex] = useState(0);
    const scrollX = useRef(new Animated.Value(0)).current;

    // Animation refs for entry
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
        ]).start();
    }, []);

    const handleScroll = Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: false }
    );

    const viewabilityConfig = { viewAreaCoveragePercentThreshold: 50 };
    const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
        if (viewableItems.length > 0) {
            setActiveIndex(viewableItems[0].index);
        }
    }).current;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Base Gradient Layer */}
            <LinearGradient
                colors={[Colors.primaryDark, Colors.primary]}
                style={StyleSheet.absoluteFill}
            />

            {/* Dynamic Background Glows */}
            <Animated.View style={[
                styles.glowContainer,
                { opacity: fadeAnim }
            ]}>
                <View style={[styles.glow, { backgroundColor: slides[activeIndex].accent, top: -100, right: -100 }]} />
                <View style={[styles.glow, { backgroundColor: Colors.primaryLight, bottom: -150, left: -50, width: 400, height: 400 }]} />
            </Animated.View>

            <SafeAreaView style={styles.safe}>
                <Animated.View style={[
                    styles.content,
                    { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
                ]}>
                    {/* Brand Header */}
                    <View style={styles.header}>
                        <View style={styles.logoRow}>
                            <View style={styles.iconGlowWrap}>
                                <Shield size={24} color={Colors.accent} fill={Colors.accent + '20'} />
                            </View>
                            <Text style={styles.brandName}>NEXUS <Text style={{ color: Colors.accent }}>VELOCITY</Text></Text>
                        </View>
                        <View style={styles.versionBadge}>
                            <Text style={styles.versionText}>SYSTEM v4.02.BR</Text>
                        </View>
                    </View>

                    {/* Onboarding Carousel */}
                    <FlatList
                        data={slides}
                        keyExtractor={(item) => item.id}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onScroll={handleScroll}
                        onViewableItemsChanged={onViewableItemsChanged}
                        viewabilityConfig={viewabilityConfig}
                        renderItem={({ item }) => (
                            <View style={styles.slide}>
                                <View style={styles.slideCard}>
                                    <LinearGradient
                                        colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
                                        style={styles.cardGlass}
                                    />
                                    <View style={[styles.iconBox, { borderColor: item.accent + '40' }]}>
                                        <View style={[styles.iconInnerGlow, { backgroundColor: item.accent }]} />
                                        {item.icon}
                                    </View>
                                    <Text style={styles.slideTitle}>{item.title}</Text>
                                    <Text style={styles.slideDescription}>{item.description}</Text>
                                </View>
                            </View>
                        )}
                    />

                    {/* Controls Footer */}
                    <View style={styles.controls}>
                        {/* Pagination */}
                        <View style={styles.pagination}>
                            {slides.map((_, i) => {
                                const dotWidth = scrollX.interpolate({
                                    inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                                    outputRange: [8, 24, 8],
                                    extrapolate: 'clamp',
                                });
                                return (
                                    <Animated.View
                                        key={i}
                                        style={[
                                            styles.dot,
                                            { width: dotWidth },
                                            activeIndex === i && { backgroundColor: Colors.accent }
                                        ]}
                                    />
                                );
                            })}
                        </View>

                        <TouchableOpacity
                            style={styles.mainBtn}
                            onPress={() => router.push('/(auth)/login')}
                            activeOpacity={0.9}
                        >
                            <LinearGradient
                                colors={Colors.gradAccent}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.btnGradient}
                            >
                                <Text style={styles.mainBtnText}>INITIALIZE WORKSPACE</Text>
                                <Zap size={18} color="#FFF" fill="#FFF" />
                            </LinearGradient>
                        </TouchableOpacity>

                        <View style={styles.securityRow}>
                            <Shield size={12} color={Colors.textMuted} />
                            <Text style={styles.securityText}>ENCRYPTED B2B END-TO-END</Text>
                        </View>
                    </View>
                </Animated.View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    glowContainer: {
        ...StyleSheet.absoluteFillObject,
        overflow: 'hidden',
    },
    glow: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
        opacity: 0.15,
        // blur is not natively supported without Skia/BlurView, using opacity and size
    },
    safe: {
        flex: 1,
    },
    content: {
        flex: 1,
    },
    header: {
        paddingVertical: Spacing.xl,
        alignItems: 'center',
    },
    logoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    iconGlowWrap: {
        padding: 8,
        borderRadius: 12,
        backgroundColor: Colors.accent + '15',
        borderWidth: 1,
        borderColor: Colors.accent + '30',
    },
    brandName: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.textInverse,
        letterSpacing: 2,
    },
    versionBadge: {
        marginTop: 8,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 100,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    versionText: {
        fontSize: 10,
        color: Colors.textMuted,
        fontWeight: '700',
        letterSpacing: 1,
    },
    slide: {
        width: width,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
    },
    slideCard: {
        width: '100%',
        padding: Spacing.xl,
        borderRadius: Radius.xxl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        overflow: 'hidden',
    },
    cardGlass: {
        ...StyleSheet.absoluteFillObject,
    },
    iconBox: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: 'rgba(255,255,255,0.03)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        marginBottom: Spacing.xxl,
    },
    iconInnerGlow: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        opacity: 0.1,
    },
    slideTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.textInverse,
        textAlign: 'center',
        marginBottom: Spacing.md,
    },
    slideDescription: {
        fontSize: 16,
        color: Colors.textMuted,
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: Spacing.md,
    },
    controls: {
        padding: Spacing.xl,
        paddingBottom: Spacing.xxl,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: Spacing.xl * 1.5,
    },
    dot: {
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.15)',
    },
    mainBtn: {
        height: 64,
        borderRadius: Radius.lg,
        overflow: 'hidden',
        ...Shadow.accent,
    },
    btnGradient: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.md,
    },
    mainBtnText: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 2,
    },
    securityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginTop: Spacing.lg,
    },
    securityText: {
        fontSize: 10,
        color: Colors.textMuted,
        fontWeight: '600',
        letterSpacing: 1,
    },
});
