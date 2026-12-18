import React from 'react';
import { KeyboardAvoidingView, Modal, ModalProps, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface AppModalProps extends ModalProps {
  visible: boolean;
  onClose?: () => void;
  children: React.ReactNode;
}

export function AppModal({ visible, onClose, children, ...rest }: AppModalProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
      {...rest}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: Math.max(20, insets.top + 8),
          paddingBottom: Math.max(20, insets.bottom + 8),
          paddingHorizontal: Math.max(16, insets.left, insets.right),
        }}
      >
        <View style={{ width: '100%', alignItems: 'center' }}>{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default AppModal;
