import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { styles } from '../css/OwnerDashboard.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { BuildingIcon, ListIcon, EditPencilIcon, ChevronIcon } from './DashboardIcons';

interface DashboardTabToggleProps {
  activeTab: 'floor' | 'list';
  onSelectTab: (tab: 'floor' | 'list') => void;
  dropdownOpen: boolean;
  onToggleDropdown: () => void;
  onOpenAddModal: () => void;
  onOpenRemoveModal: () => void;
}

export const DashboardTabToggle: React.FC<DashboardTabToggleProps> = ({
  activeTab,
  onSelectTab,
  dropdownOpen,
  onToggleDropdown,
  onOpenAddModal,
  onOpenRemoveModal,
}) => {
  const { t } = useLanguage();
  return (
    <>
      {/* TOGGLE SELECTOR & EDIT BUTTON BESIDE LIST VIEW */}
      <View style={styles.tabToggleRow}>
        <View style={styles.tabToggleContainer}>
          <Pressable
            onPress={() => onSelectTab('floor')}
            style={[styles.tabButton, activeTab === 'floor' && styles.tabButtonActive]}
          >
            <BuildingIcon />
            <Text style={[styles.tabText, activeTab === 'floor' && styles.tabTextActive]}>
              {t('floor_view')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onSelectTab('list')}
            style={[styles.tabButton, activeTab === 'list' && styles.tabButtonActive]}
          >
            <ListIcon />
            <Text style={[styles.tabText, activeTab === 'list' && styles.tabTextActive]}>
              {t('list_view')}
            </Text>
          </Pressable>
        </View>

        {/* EDIT BUTTON BESIDE LIST VIEW */}
        <Pressable
          onPress={onToggleDropdown}
          style={[styles.editButton, dropdownOpen && styles.editButtonActive]}
        >
          <EditPencilIcon />
          <Text style={styles.editText}>{t('edit')}</Text>
          <ChevronIcon isDown={!dropdownOpen} />
        </Pressable>
      </View>

      {/* EDIT DROPDOWN MENU */}
      {dropdownOpen && (
        <View style={styles.dropdownMenu}>
          <Pressable
            style={styles.dropdownItem}
            onPress={onOpenAddModal}
          >
            <View style={styles.dropdownAddIconCircle}>
              <Text style={styles.dropdownAddIconText}>+</Text>
            </View>
            <View style={styles.dropdownItemTextWrap}>
              <Text style={styles.dropdownItemTitle}>{t('add_floors')}</Text>
              <Text style={styles.dropdownItemSubtitle}>{t('set_rooms_and_beds')}</Text>
            </View>
          </Pressable>

          <View style={styles.dropdownDivider} />

          <Pressable
            style={styles.dropdownItem}
            onPress={onOpenRemoveModal}
          >
            <View style={styles.dropdownRemoveIconCircle}>
              <Text style={styles.dropdownRemoveIconText}>−</Text>
            </View>
            <View style={styles.dropdownItemTextWrap}>
              <Text style={[styles.dropdownItemTitle, { color: '#DC2626' }]}>
                {t('remove_floors')}
              </Text>
              <Text style={styles.dropdownItemSubtitle}>{t('delete_existing_floor')}</Text>
            </View>
          </Pressable>
        </View>
      )}
    </>
  );
};
