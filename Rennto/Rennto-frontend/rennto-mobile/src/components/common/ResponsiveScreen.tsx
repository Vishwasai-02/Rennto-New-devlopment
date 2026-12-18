import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive } from '../../utils/responsive';

export interface ResponsiveScreenProps {
  children: React.ReactNode;
  edges?: Edge[];
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  scrollViewProps?: Omit<ScrollViewProps, 'contentContainerStyle' | 'style'>;
  withHorizontalPadding?: boolean;
}

/**
 * Reusable safe-area, keyboard-aware, responsive screen container.
 * Adapts to 320dp-480dp+ Android screens, punch-hole cutouts, curved edges,
 * and gesture/3-button navigation bars.
 */
export const ResponsiveScreen: React.FC<ResponsiveScreenProps> = ({
  children,
  edges = ['top', 'left', 'right', 'bottom'],
  scrollable = false,
  keyboardAvoiding = true,
  backgroundColor = '#FFFFFF',
  style,
  contentContainerStyle,
  scrollViewProps,
  withHorizontalPadding = false,
}) => {
  const { safeHorizontal } = useResponsive();

  const innerContent = scrollable ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[
        { flexGrow: 1 },
        withHorizontalPadding ? { paddingHorizontal: safeHorizontal } : undefined,
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...scrollViewProps}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        { flex: 1 },
        withHorizontalPadding ? { paddingHorizontal: safeHorizontal } : undefined,
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[{ flex: 1, backgroundColor }, style]}
    >
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {innerContent}
        </KeyboardAvoidingView>
      ) : (
        innerContent
      )}
    </SafeAreaView>
  );
};

export default ResponsiveScreen;
