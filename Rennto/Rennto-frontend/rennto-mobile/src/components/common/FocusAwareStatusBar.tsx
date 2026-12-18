import React, { useEffect } from 'react';
import { StatusBar, StatusBarProps, StatusBarStyle, Platform } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

export type FocusAwareStatusBarStyle = 'default' | 'auto' | 'light-content' | 'dark-content' | (string & {});

export interface FocusAwareStatusBarProps extends Omit<StatusBarProps, 'barStyle'> {
  barStyle?: 'default' | 'auto' | 'light-content' | 'dark-content';
  backgroundColor?: string;
  translucent?: boolean;
  [key: string]: any;
}

export const FocusAwareStatusBar: React.FC<FocusAwareStatusBarProps> = ({
  barStyle = 'dark-content',
  backgroundColor,
  translucent,
  ...rest
}) => {
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused) {
      if (barStyle) {
        StatusBar.setBarStyle(barStyle as StatusBarStyle, true);
      }
      if (Platform.OS === 'android') {
        const bg =
          backgroundColor !== undefined
            ? backgroundColor
            : barStyle === 'light-content'
            ? 'transparent'
            : '#FFFFFF';
        if (typeof (StatusBar as any).setBackgroundColor === 'function') {
          (StatusBar as any).setBackgroundColor(bg, true);
        }
        if (translucent !== undefined && typeof (StatusBar as any).setTranslucent === 'function') {
          (StatusBar as any).setTranslucent(translucent);
        }
      }
    }
  }, [isFocused, barStyle, backgroundColor, translucent]);

  if (!isFocused) {
    return null;
  }

  const effectiveBg =
    backgroundColor !== undefined
      ? backgroundColor
      : barStyle === 'light-content'
      ? 'transparent'
      : '#FFFFFF';

  const NativeStatusBar = StatusBar as any;

  return (
    <NativeStatusBar
      barStyle={barStyle as any}
      backgroundColor={effectiveBg}
      translucent={translucent}
      {...rest}
    />
  );
};

export default FocusAwareStatusBar;
