import React, { useCallback, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../utils/LanguageContext';

export interface LanguageDropdownProps {
  onOpenChange?: (isOpen: boolean) => void;
  onSelectLanguage?: (code: string) => void;
  testID?: string;
}

export const LanguageDropdown: React.FC<LanguageDropdownProps> = ({
  onOpenChange,
  onSelectLanguage,
  testID = 'language-dropdown',
}) => {
  const { language, setLanguage, languages, t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const triggerRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({
    top: Math.max(insets.top + 48, 64),
    right: Math.max(insets.right + 16, 16),
  });

  const activeLanguage =
    languages.find((item) => item.code === language) ?? languages[0];

  const updateOpenState = useCallback(
    (nextOpen: boolean) => {
      setIsOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [onOpenChange]
  );

  const openDropdown = useCallback(() => {
    if (triggerRef.current?.measureInWindow) {
      triggerRef.current.measureInWindow((x: number, y: number, width: number, height: number) => {
        if (width > 0 && height > 0) {
          const rightOffset = Math.max(12, screenWidth - (x + width));
          setMenuPos({
            top: y + height + 6,
            right: rightOffset,
          });
        } else {
          setMenuPos({
            top: Math.max(insets.top + 48, 64),
            right: Math.max(insets.right + 16, 16),
          });
        }
        updateOpenState(true);
      });
    } else {
      updateOpenState(true);
    }
  }, [insets.right, insets.top, screenWidth, updateOpenState]);

  const closeDropdown = useCallback(() => {
    updateOpenState(false);
  }, [updateOpenState]);

  const handleSelect = useCallback(
    async (code: string) => {
      await setLanguage(code);
      closeDropdown();
      onSelectLanguage?.(code);
    },
    [setLanguage, closeDropdown, onSelectLanguage]
  );

  return (
    <View ref={triggerRef} collapsable={false}>
      <Pressable
        onPress={() => (isOpen ? closeDropdown() : openDropdown())}
        style={({ pressed }) => [
          styles.triggerButton,
          isOpen && styles.triggerButtonActive,
          pressed && styles.triggerButtonPressed,
        ]}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${t('select_language') || 'Select Language'}: ${t(`lang_${activeLanguage.code}`) || activeLanguage.name}`}
        testID={testID}
      >
        <Ionicons name="globe-outline" size={15} color="#5B21B6" />
        <Text style={styles.triggerText} numberOfLines={1}>
          {activeLanguage.nativeName}
        </Text>
        <Ionicons
          name={isOpen ? 'chevron-up' : 'chevron-down'}
          size={14}
          color="#5B21B6"
        />
      </Pressable>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeDropdown}
      >
        <Pressable
          style={styles.backdrop}
          onPress={closeDropdown}
          testID={`${testID}-backdrop`}
        >
          <View
            style={[
              styles.dropdownMenu,
              {
                top: menuPos.top,
                right: menuPos.right,
              },
            ]}
            onStartShouldSetResponder={() => true}
            testID={`${testID}-menu`}
          >
            <Text style={styles.menuHeader}>
              {t('select_language') || 'Select Language'}
            </Text>

            {languages.map((lang, idx) => {
              const isSelected = lang.code === language;
              const isLast = idx === languages.length - 1;
              const localizedLangName = t(`lang_${lang.code}`) || lang.name;
              return (
                <TouchableOpacity
                  key={lang.code}
                  activeOpacity={0.75}
                  onPress={() => handleSelect(lang.code)}
                  style={[
                    styles.menuItem,
                    isSelected && styles.menuItemSelected,
                    isLast && styles.menuItemLast,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${localizedLangName} (${lang.nativeName})`}
                  testID={`${testID}-option-${lang.code}`}
                >
                  <View style={styles.menuItemTextWrap}>
                    <Text
                      style={[
                        styles.menuItemNative,
                        isSelected && styles.menuItemNativeSelected,
                      ]}
                    >
                      {lang.nativeName}
                    </Text>
                    <Text style={styles.menuItemEnglish}>{localizedLangName}</Text>
                  </View>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#6D28D9"
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  triggerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    borderRadius: 18,
    paddingVertical: 6,
    paddingHorizontal: 11,
    shadowColor: '#2A0845',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  triggerButtonActive: {
    borderColor: '#7C3AED',
    backgroundColor: '#F5F3FF',
  },
  triggerButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  triggerText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#3B0764',
    maxWidth: 92,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
  },
  dropdownMenu: {
    position: 'absolute',
    width: 196,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#EDE9FE',
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  menuHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 4,
  },
  menuItemLast: {
    marginBottom: 0,
  },
  menuItemSelected: {
    backgroundColor: '#F5F3FF',
  },
  menuItemTextWrap: {
    flex: 1,
    marginRight: 8,
  },
  menuItemNative: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  menuItemNativeSelected: {
    color: '#5B21B6',
  },
  menuItemEnglish: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
});

export default LanguageDropdown;
