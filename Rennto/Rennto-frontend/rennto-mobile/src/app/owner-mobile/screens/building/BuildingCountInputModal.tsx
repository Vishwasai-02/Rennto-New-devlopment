import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from 'react-native';
import { useLanguage } from '../../../../utils/LanguageContext';
import { SearchInputField } from '../../../../presentation/components/common/SearchInputField';
import { modalStyles } from './OwnerEditBuildingModal.styles';

export interface BuildingCountInputModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  placeholder: string;
  value: string;
  onChangeText: (val: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel?: string;
}

/**
 * Centered numeric count prompt matching the registration flow's ApplyRoomsModal.
 */
export function BuildingCountInputModal({
  visible,
  title,
  subtitle,
  placeholder,
  value,
  onChangeText,
  onCancel,
  onSubmit,
  submitLabel,
}: BuildingCountInputModalProps) {
  const { t } = useLanguage();
  const resolvedSubmitLabel = submitLabel || t('add_action');
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <Pressable style={modalStyles.countModalBackdrop} onPress={onCancel}>
          <Pressable style={modalStyles.countModalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={[modalStyles.countModalTitle, !subtitle && { marginBottom: 18 }]}>
              {title}
            </Text>
            {Boolean(subtitle) && (
              <Text style={modalStyles.countModalSubtitle}>{subtitle}</Text>
            )}

            <View style={modalStyles.countInputBox}>
              <SearchInputField
                style={modalStyles.countInput}
                placeholder={placeholder}
                placeholderTextColor="#94A3B8"
                value={value}
                onChangeText={onChangeText}
                keyboardType="numeric"
                cursorColor="#8B5CF6"
                selectionColor="#8B5CF6"
                returnKeyType="done"
                onSubmitEditing={onSubmit}
                autoFocus
              />
            </View>

            <View style={modalStyles.countBtnRow}>
              <Pressable onPress={onCancel} style={modalStyles.countCancelBtn}>
                <Text style={modalStyles.countCancelText}>{t('cancel')}</Text>
              </Pressable>
              <Pressable onPress={onSubmit} style={modalStyles.countSubmitBtn}>
                <Text style={modalStyles.countSubmitText}>{resolvedSubmitLabel}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default BuildingCountInputModal;
