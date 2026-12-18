import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FocusAwareStatusBar } from '../../../components/common/FocusAwareStatusBar';
import { useLanguage } from '../../../utils/LanguageContext';

export default function OwnerLoginScreen() {
  const { t } = useLanguage();
  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="dark-content" />
      <Text style={styles.text}>{t('login_screen')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  text: { fontSize: 20 }
});
