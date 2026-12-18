import React, { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/navigation.types';
import { Brand, Button, Heading, Screen } from '../../components/UI';
import { colors } from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

interface SlideItem {
  emoji: string;
  title: string;
  body: string;
}

const slides: Record<'tenant' | 'owner', SlideItem[]> = {
  tenant: [
    {
      emoji: '⌕',
      title: 'Find a place that fits',
      body: 'Explore spaces by location, price, amenities and availability.',
    },
    {
      emoji: '✓',
      title: 'Apply with confidence',
      body: 'Submit your details and follow your application and booking status.',
    },
    {
      emoji: '⌂',
      title: 'Manage your stay',
      body: 'Keep rent, agreements, maintenance and important notices together.',
    },
  ],
  owner: [
    {
      emoji: '▦',
      title: 'Bring your property online',
      body: 'Register your details and complete Rennto’s owner verification.',
    },
    {
      emoji: '⌂',
      title: 'Manage every space',
      body: 'Organize buildings, floors, rooms and beds with their own rent and availability.',
    },
    {
      emoji: '↗',
      title: 'Run your property business',
      body: 'Review applications, monitor occupancy and track payments and maintenance.',
    },
  ],
};

export function OnboardingScreen({ navigation, route }: Props) {
  const role: 'tenant' | 'owner' = (route.params?.role ?? 'tenant') as 'tenant' | 'owner';
  const items = slides[role];
  const [index, setIndex] = useState(0);
  const item = items[index];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: 14, paddingBottom: 20 }}>
        <Brand />
        <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 28 }}>
          <View
            style={{
              height: 230,
              borderRadius: 28,
              backgroundColor: colors.mint,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 30,
            }}
          >
            <Text style={{ fontSize: 92, color: colors.green }}>{item.emoji}</Text>
            <View
              style={{
                position: 'absolute',
                width: 150,
                height: 1,
                backgroundColor: '#C5E1D1',
                bottom: 48,
              }}
            />
          </View>

          <Text
            style={{
              fontSize: 12,
              fontWeight: '800',
              letterSpacing: 1.4,
              color: colors.green,
              marginBottom: 10,
            }}
          >
            STEP {index + 1} OF {items.length}
          </Text>

          <Heading title={item.title} subtitle={item.body} />

          <View style={{ flexDirection: 'row', gap: 7, marginBottom: 26 }}>
            {items.map((_, i) => (
              <View
                key={i}
                style={{
                  height: 5,
                  flex: 1,
                  borderRadius: 9,
                  backgroundColor: i === index ? colors.green : '#DDE5DF',
                }}
              />
            ))}
          </View>

          <Button
            title={index === items.length - 1 ? 'Get started' : 'Continue'}
            onPress={() =>
              index < items.length - 1
                ? setIndex(index + 1)
                : navigation.navigate('Login', { role })
            }
          />
          <View style={{ height: 10 }} />
          <Button
            title="Skip introduction"
            secondary
            onPress={() => navigation.navigate('Login', { role })}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

export default OnboardingScreen;
