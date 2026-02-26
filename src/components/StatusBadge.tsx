import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontSize, FontWeight, Radius } from '../theme'; // Keep FontSize, FontWeight, Radius as they are used in styles
import { useTheme } from '../context/ThemeContext';
import { TaskStatus } from '../types';

interface StatusBadgeProps {
    status: TaskStatus;
    size?: 'sm' | 'md' | 'lg';
}

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
    const { colors } = useTheme();
    const config = {
        assigned: { label: 'ASSIGNED', color: colors.status.assigned, bg: colors.status.assignedBg },
        in_progress: { label: 'IN PROGRESS', color: colors.status.in_progress, bg: colors.status.in_progressBg },
        completed: { label: 'COMPLETED', color: colors.status.completed, bg: colors.status.completedBg },
    }[status];

    const isSm = size === 'sm';
    const isLg = size === 'lg';

    return (
        <View style={[
            styles.container,
            { backgroundColor: config.bg, borderColor: config.color + '40' },
            isSm && styles.sm,
            isLg && styles.lg
        ]}>
            <View style={[
                styles.dot,
                { backgroundColor: config.color, shadowColor: config.color },
                isSm && styles.smDot,
                isLg && styles.lgDot
            ]} />
            <Text style={[
                styles.text,
                { color: config.color },
                isSm && styles.smText,
                isLg && styles.lgText
            ]}>
                {config.label}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        gap: 6,
    },
    sm: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        gap: 4,
    },
    lg: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        gap: 8,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 4,
        elevation: 4,
    },
    smDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
    },
    lgDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    text: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
    },
    smText: {
        fontSize: 8,
    },
    lgText: {
        fontSize: 12,
    },
});
