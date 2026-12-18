import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RENNTO_THEME } from '../../theme/colors';

export interface GradientCTAButtonProps {
  title: string;
  onPress: () => void;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  variant?: 'primary' | 'outline';
  colors?: [string, string, ...string[]];
  style?: ViewStyle;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
}

export const GradientCTAButton: React.FC<GradientCTAButtonProps> = ({
  title,
  onPress,
  icon,
  variant = 'primary',
  colors = RENNTO_THEME.BRAND_GRADIENT,
  style,
  disabled = false,
  testID,
  accessibilityLabel,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () =>
    Animated.timing(scaleAnim, { toValue: 0.96, duration: 100, useNativeDriver: true }).start();

  const handlePressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, friction: 4, tension: 40, useNativeDriver: true }).start();

  const pressableProps = {
    onPress,
    onPressIn: handlePressIn,
    onPressOut: handlePressOut,
    disabled,
    accessibilityRole: 'button' as const,
    accessibilityLabel: accessibilityLabel ?? title,
    testID,
    style: [{ width: '100%' as const }, style],
  };

  if (variant === 'outline') {
    return (
      <Pressable {...pressableProps}>
        <Animated.View style={[styles.outlineContainer, { transform: [{ scale: scaleAnim }] }]}>
          {icon && (
            <MaterialCommunityIcons
              name={icon}
              size={20}
              color={RENNTO_THEME.PRIMARY}
              style={styles.iconMargin}
            />
          )}
          <Text style={styles.outlineText}>{title}</Text>
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <Pressable {...pressableProps}>
      <Animated.View style={[styles.buttonWrapper, { transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.8 }}
          style={styles.gradient}
        >
          <View style={styles.contentRow}>
            {icon && (
              <MaterialCommunityIcons
                name={icon}
                size={22}
                color={RENNTO_THEME.WHITE}
                style={styles.iconMargin}
              />
            )}
            <Text style={styles.primaryText}>{title}</Text>
          </View>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  buttonWrapper: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: RENNTO_THEME.SHADOW_COLOR,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
  gradient: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconMargin: { marginRight: 10 },
  primaryText: {
    color: RENNTO_THEME.WHITE,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  outlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 17,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: RENNTO_THEME.PRIMARY,
    backgroundColor: RENNTO_THEME.WHITE,
  },
  outlineText: {
    color: RENNTO_THEME.PRIMARY,
    fontSize: 15,
    fontWeight: '700',
  },
});
