import React from 'react';
import {
    TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle, TextStyle,
} from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Shadow, Spacing } from '../theme';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';

interface ButtonProps {
    label: string;
    onPress: () => void;
    variant?: Variant;
    loading?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    size?: 'sm' | 'md' | 'lg';
    style?: ViewStyle;
}

const variantStyles: Record<Variant, { bg: string; text: string; border?: string }> = {
    primary: { bg: Colors.accent, text: Colors.textInverse },
    secondary: { bg: Colors.surface, text: Colors.text, border: Colors.border },
    success: { bg: Colors.success, text: Colors.textInverse },
    danger: { bg: Colors.danger, text: Colors.textInverse },
    ghost: { bg: 'transparent', text: Colors.accent, border: Colors.accent },
};

export default function Button({
    label,
    onPress,
    variant = 'primary',
    loading = false,
    disabled = false,
    fullWidth = true,
    size = 'md',
    style,
}: ButtonProps) {
    const v = variantStyles[variant];
    const isDisabled = disabled || loading;

    return (
        <TouchableOpacity
            style={[
                styles.base,
                { backgroundColor: v.bg, borderColor: v.border ?? 'transparent', borderWidth: v.border ? 1.5 : 0 },
                size === 'sm' && styles.sm,
                size === 'lg' && styles.lg,
                fullWidth && styles.fullWidth,
                isDisabled && styles.disabled,
                variant === 'primary' && Shadow.accent,
                style,
            ]}
            onPress={onPress}
            disabled={isDisabled}
            activeOpacity={0.8}
        >
            {loading ? (
                <ActivityIndicator color={v.text} size="small" />
            ) : (
                <Text style={[styles.text, { color: v.text }, size === 'sm' && styles.textSm, size === 'lg' && styles.textLg]}>
                    {label}
                </Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    base: {
        paddingVertical: Spacing.base,
        paddingHorizontal: Spacing.xl,
        borderRadius: Radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 52,
    },
    sm: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.base, minHeight: 38, borderRadius: Radius.md },
    lg: { paddingVertical: Spacing.lg, borderRadius: Radius.xl, minHeight: 60 },
    fullWidth: { width: '100%' },
    disabled: { opacity: 0.5 },
    text: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        letterSpacing: 0.5,
    },
    textSm: { fontSize: FontSize.sm },
    textLg: { fontSize: FontSize.lg },
});
