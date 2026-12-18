import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ImageSourcePropType,
  ViewStyle,
  StyleProp,
  ImageStyle,
} from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';

export interface EmptyStateProps {
  /** Optional custom image / illustration (e.g., PNG illustration) */
  imageSource?: ImageSourcePropType;
  imageStyle?: StyleProp<ImageStyle>;

  /** Icon identifier if image is not supplied */
  iconName?: string;
  iconFamily?: 'Ionicons' | 'Feather' | 'MaterialCommunityIcons';
  iconSize?: number;
  iconColor?: string;

  /** Background colors for the icon badge rings */
  badgeColor?: string;
  badgeBorderColor?: string;

  /** Main heading */
  title: string;

  /** Descriptive friendly subtitle */
  subtitle?: string;

  /** Primary call-to-action button */
  actionLabel?: string;
  onAction?: () => void;

  /** Secondary action button */
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;

  /** Container styling overrides */
  style?: StyleProp<ViewStyle>;

  /** If true, renders a slightly more compact layout for cards/modals */
  compact?: boolean;
}

export function EmptyState({
  imageSource,
  imageStyle,
  iconName = 'file-tray-outline',
  iconFamily = 'Ionicons',
  iconSize = 34,
  iconColor = '#7C3AED',
  badgeColor = '#EDE9FE',
  badgeBorderColor = '#DDD6FE',
  title,
  subtitle,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  style,
  compact = false,
}: EmptyStateProps) {
  const renderIcon = () => {
    if (iconFamily === 'Feather') {
      return <Feather name={iconName as any} size={iconSize} color={iconColor} />;
    }
    if (iconFamily === 'MaterialCommunityIcons') {
      return (
        <MaterialCommunityIcons name={iconName as any} size={iconSize} color={iconColor} />
      );
    }
    return <Ionicons name={iconName as any} size={iconSize} color={iconColor} />;
  };

  return (
    <View style={[styles.container, compact && styles.containerCompact, style]}>
      {imageSource ? (
        <Image
          source={imageSource}
          style={[styles.image, compact && styles.imageCompact, imageStyle]}
          resizeMode="contain"
        />
      ) : (
        <View
          style={[
            styles.outerRing,
            compact && styles.outerRingCompact,
            { backgroundColor: badgeColor, borderColor: badgeBorderColor },
          ]}
        >
          <View style={[styles.innerBadge, compact && styles.innerBadgeCompact]}>
            {renderIcon()}
          </View>
        </View>
      )}

      <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>

      {Boolean(subtitle) && (
        <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>{subtitle}</Text>
      )}

      {Boolean(actionLabel && onAction) && (
        <TouchableOpacity
          style={[styles.actionBtn, compact && styles.actionBtnCompact]}
          onPress={onAction}
          activeOpacity={0.82}
        >
          <Text style={styles.actionBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}

      {Boolean(secondaryActionLabel && onSecondaryAction) && (
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={onSecondaryAction}
          activeOpacity={0.7}
        >
          <Text style={styles.secondaryBtnText}>{secondaryActionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    backgroundColor: 'transparent',
    borderRadius: 20,
  },
  containerCompact: {
    flex: 0,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  image: {
    width: 210,
    height: 190,
    marginBottom: 8,
    alignSelf: 'center',
  },
  imageCompact: {
    width: 140,
    height: 130,
    marginBottom: 6,
    alignSelf: 'center',
  },
  outerRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  outerRingCompact: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 4,
  },
  innerBadge: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  innerBadgeCompact: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 10,
    letterSpacing: -0.2,
  },
  titleCompact: {
    fontSize: 15,
    marginTop: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 5,
    paddingHorizontal: 12,
    maxWidth: 320,
    fontWeight: '500',
  },
  subtitleCompact: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  actionBtn: {
    backgroundColor: '#7C3AED',
    paddingVertical: 12,
    paddingHorizontal: 26,
    borderRadius: 14,
    marginTop: 18,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  actionBtnCompact: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 10,
    marginTop: 12,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  secondaryBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  secondaryBtnText: {
    color: '#64748B',
    fontSize: 12.5,
    fontWeight: '600',
  },
});

export default EmptyState;
