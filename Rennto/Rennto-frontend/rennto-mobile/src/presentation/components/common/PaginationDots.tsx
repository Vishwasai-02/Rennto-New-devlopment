import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { RENNTO_THEME } from '../../theme/colors';

export interface PaginationDotsProps {
  total: number;
  activeIndex: number;
  activeColor?: string;
  inactiveColor?: string;
}

export const PaginationDots: React.FC<PaginationDotsProps> = ({
  total,
  activeIndex,
  activeColor = RENNTO_THEME.PRIMARY,
  inactiveColor = '#E0E0E0',
}) => {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {Array.from({ length: total }).map((_, index) => {
        const isActive = activeIndex === index;
        return (
          <Dot
            key={index}
            isActive={isActive}
            activeColor={activeColor}
            inactiveColor={inactiveColor}
          />
        );
      })}
    </View>
  );
};

interface DotProps {
  isActive: boolean;
  activeColor: string;
  inactiveColor: string;
}

const Dot: React.FC<DotProps> = ({ isActive, activeColor, inactiveColor }) => {
  const scaleAnim = useRef(new Animated.Value(isActive ? 1.35 : 1)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isActive ? 1.35 : 1,
      friction: 6,
      useNativeDriver: true,
    }).start();
  }, [isActive, scaleAnim]);

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          transform: [{ scale: scaleAnim }],
          backgroundColor: isActive ? activeColor : inactiveColor,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  dot: {
    height: 6,
    width: 6,
    borderRadius: 3,
    marginHorizontal: 4,
  },
});
