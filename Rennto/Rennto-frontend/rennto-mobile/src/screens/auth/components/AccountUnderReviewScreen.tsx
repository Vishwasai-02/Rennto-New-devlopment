import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import { FocusAwareStatusBar } from '../../../components/common/FocusAwareStatusBar';
import { styles } from '../RegisterScreen.styles';
import { useBuilding } from '../../../context/BuildingContext';
import { useLanguage } from '../../../utils/LanguageContext';

const pendingConfirmationVideo = require('../../../../assets/images/PendingConfirmation.mp4');

function ReviewVideo() {
  const player = useVideoPlayer(pendingConfirmationVideo, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <VideoView
      player={player}
      style={styles.reviewVideo}
      nativeControls={false}
      contentFit="contain"
    />
  );
}

interface AccountUnderReviewScreenProps {
  navigation: any;
}

export function AccountUnderReviewScreen({ navigation }: AccountUnderReviewScreenProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [secondsRemaining, setSecondsRemaining] = useState(5);
  const { refreshBuildingData } = useBuilding();

  useEffect(() => {
    // Pre-fetch and synchronize owner building data in background during countdown
    refreshBuildingData().catch(() => {});

    setSecondsRemaining(5);

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    const navTimer = setTimeout(() => {
      if (navigation?.reset) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'OwnerDashboard' }],
        });
      } else if (navigation?.replace) {
        navigation.replace('OwnerDashboard');
      } else if (navigation?.navigate) {
        navigation.navigate('OwnerDashboard');
      }
    }, 5000);

    return () => {
      clearInterval(timer);
      clearTimeout(navTimer);
    };
  }, [navigation, refreshBuildingData]);

  const formatTimer = (totalSec: number) => {
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    return `${hours.toString().padStart(2, '0')}h : ${minutes
      .toString()
      .padStart(2, '0')}m : ${seconds.toString().padStart(2, '0')}s`;
  };

  return (
    <View style={[styles.reviewContainer, { paddingTop: insets.top }]}>
      <FocusAwareStatusBar barStyle="dark-content" />
      <ReviewVideo />
      <Text style={styles.reviewTitle}>{t('account_under_review')}</Text>
      <Text style={styles.reviewSubtitle}>{t('review_time_message')}</Text>

      <View style={styles.timerPill}>
        <Text style={styles.timerText}>{formatTimer(secondsRemaining)}</Text>
      </View>

      <View style={styles.liveStatusRow}>
        <View style={styles.liveDot} />
        <Text style={styles.liveStatusText}>{t('live_updates_active')}</Text>
      </View>
    </View>
  );
}
