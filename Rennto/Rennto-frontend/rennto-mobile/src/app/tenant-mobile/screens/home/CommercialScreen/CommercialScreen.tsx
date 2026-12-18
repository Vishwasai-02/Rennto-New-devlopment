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
import { styles as s } from './CommercialScreen.styles';
import { CommercialScreenProps } from './types';
import { useLanguage } from '../../../../../utils/LanguageContext';

export function CommercialScreen({
  navigation,
  onBack,
}: CommercialScreenProps & { route?: any }) {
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
      <FocusAwareStatusBar barStyle="light-content" backgroundColor="#FF6B00" />

      {/* Top Orange Header */}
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
            <Text style={s.headerTitle}>{t('commercial_title') || 'Commercial'}</Text>
            <Text style={s.headerSubtitle}>{t('commercial_subtitle') || 'Grow Your Business'}</Text>
          </View>
          <Image
            source={require('../../../../../../assets/images/commercialLogo.png')}
            style={s.headerBuildingImage}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* Simple Coming Soon UI */}
      <View style={[s.contentContainer, { flex: 1, justifyContent: 'center' }]}>
        <View style={s.comingSoonCard}>
          <View style={s.iconCircle}>
            <Ionicons name="briefcase-outline" size={40} color="#FF6B00" />
          </View>
          <Text style={s.comingSoonTitle}>{t('coming_soon')}</Text>
          <Text style={s.comingSoonSubtitle}>
            {t('commercial_launching_soon')}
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
