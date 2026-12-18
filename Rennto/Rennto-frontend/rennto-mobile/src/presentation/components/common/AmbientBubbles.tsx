import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { RENNTO_THEME } from '../../theme/colors';

export interface AmbientBubblesProps {
  intensity?: 'subtle' | 'vibrant';
}

export const AmbientBubbles: React.FC<AmbientBubblesProps> = () => {
  const floatAnim1 = useRef(new Animated.Value(0)).current;
  const floatAnim2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop1 = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim1, {
          toValue: -15,
          duration: 3800,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim1, {
          toValue: 0,
          duration: 3800,
          useNativeDriver: true,
        }),
      ])
    );

    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim2, {
          toValue: 18,
          duration: 4400,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim2, {
          toValue: 0,
          duration: 4400,
          useNativeDriver: true,
        }),
      ])
    );

    loop1.start();
    loop2.start();

    return () => {
      loop1.stop();
      loop2.stop();
    };
  }, [floatAnim1, floatAnim2]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          styles.bubbleLeft,
          { transform: [{ translateY: floatAnim1 }] },
        ]}
      />
      <Animated.View
        style={[
          styles.bubbleRight,
          { transform: [{ translateY: floatAnim2 }] },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  bubbleLeft: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 135,
    backgroundColor: RENNTO_THEME.BUBBLE_PRIMARY,
    left: -110,
    top: -60,
  },
  bubbleRight: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: RENNTO_THEME.BUBBLE_SECONDARY,
    right: -90,
    top: 140,
  },
});
