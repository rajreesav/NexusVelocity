import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, FontSize, FontWeight, Spacing } from '../theme';

interface EmptyStateProps {
    icon?: React.ReactNode;
    title: string;
    subtitle?: string;
}

export default function EmptyState({ icon, title, subtitle }: EmptyStateProps) {
    return (
        <View style={styles.container}>
            {icon && <View style={styles.iconWrap}>{icon}</View>}
            <Text style={styles.title}>{title}</Text>
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 80,
        paddingHorizontal: Spacing.xl,
    },
    iconWrap: {
        marginBottom: Spacing.base,
        opacity: 0.4,
    },
    title: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textMuted,
        textAlign: 'center',
    },
    subtitle: {
        marginTop: Spacing.sm,
        fontSize: FontSize.sm,
        color: Colors.textLight,
        textAlign: 'center',
        lineHeight: 20,
    },
});
