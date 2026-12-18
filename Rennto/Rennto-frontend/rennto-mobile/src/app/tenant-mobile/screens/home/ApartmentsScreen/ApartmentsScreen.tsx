import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../../components/common/FocusAwareStatusBar';
import { styles as s } from './ApartmentsScreen.styles';
import { ApartmentsScreenProps } from './types';
import { useLanguage } from '../../../../../utils/LanguageContext';

export function ApartmentsScreen({
  navigation,
  onBack,
}: ApartmentsScreenProps & { route?: any }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBack) return onBack();
    if (navigation?.canGoBack?.()) return navigation.goBack();
    if (navigation?.goBack) return navigation.goBack();
    if (navigation?.navigate) navigation.navigate('TenantHome');
  };

  return (
    <View style={s.container}>
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#1E88E5" />

      {/* Top Blue Header */}
      <View
        style={[
          s.headerWrapper,
          { paddingTop: Math.max(insets.top, 16) + 6 },
        ]}
      >
        <TouchableOpacity
          style={s.backButton}
          onPress={handleBack}
          activeOpacity={0.75}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={s.headerContentRow}>
          <View style={s.headerTextCol}>
            <Text style={s.headerTitle}>{t('apartments_title') || 'Apartments'}</Text>
            <Text style={s.headerSubtitle}>{t('apartments_subtitle') || 'Modern & Spacious'}</Text>
          </View>
          <Image
            source={require('../../../../../../assets/images/apartmentLogo.png')}
            style={s.headerBuildingImage}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* Simple Coming Soon UI */}
      <View style={[s.contentContainer, { flex: 1, justifyContent: 'center' }]}>
        <View style={s.comingSoonCard}>
          <View style={s.iconCircle}>
            <Ionicons name="business-outline" size={40} color="#1E88E5" />
          </View>
          <Text style={s.comingSoonTitle}>{t('coming_soon')}</Text>
          <Text style={s.comingSoonSubtitle}>
            {t('apartments_launching_soon')}
          </Text>
          <TouchableOpacity
            style={s.notifyButton}
            onPress={handleBack}
            activeOpacity={0.85}
          >
            <Text style={s.notifyButtonText}>{t('back_to_home')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
