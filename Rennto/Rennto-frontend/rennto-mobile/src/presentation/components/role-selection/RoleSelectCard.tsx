import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RENNTO_THEME } from '../../theme/colors';
export interface RoleSelectCardProps {
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  colors?: [string, string, ...string[]];
  onPress: () => void;
  description?: string;
  testID?: string;
}

export const RoleSelectCard: React.FC<RoleSelectCardProps> = ({
  title,
  icon,
  colors = RENNTO_THEME.BRAND_GRADIENT,
  onPress,
  description,
  testID,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: 0.96,
      duration: 100,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
    onPress();
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={title}
      testID={testID}
      style={styles.pressable}
    >
      <Animated.View style={[styles.cardWrapper, { transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <View style={styles.buttonContent}>
            <View style={styles.iconCircle}>
              <MaterialCommunityIcons
                name={icon}
                size={22}
                color={RENNTO_THEME.WHITE}
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.title}>{title}</Text>
              {description ? (
                <Text style={styles.description} numberOfLines={1}>
                  {description}
                </Text>
              ) : null}
            </View>
            <View style={styles.rightSlot}>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color="rgba(255,255,255,0.7)"
              />
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pressable: {
    width: '92%',
    alignSelf: 'center',
    marginBottom: 14,
  },
  cardWrapper: {
    borderRadius: 16,
    shadowColor: RENNTO_THEME.SHADOW_COLOR,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.23,
    shadowRadius: 9,
    elevation: 7,
  },
  gradient: {
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderRadius: 16,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightSlot: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '700',
    color: RENNTO_THEME.WHITE,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  description: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
    textAlign: 'center',
  },
});
