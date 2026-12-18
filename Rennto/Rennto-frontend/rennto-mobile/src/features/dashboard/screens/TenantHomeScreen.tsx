import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { styles } from './TenantHomeScreen.styles';

export default function TenantHomeScreen() {
  const navigation = useNavigation<any>();

  const categories = [
    { id: '1', name: 'Apartment', icon: 'office-building' },
    { id: '2', name: 'Villa', icon: 'home-modern' },
    { id: '3', name: 'Studio', icon: 'home-variant' },
    { id: '4', name: 'Shared', icon: 'account-group' },
  ];

  const featuredProperties = [
    {
      id: '1',
      title: 'Skyline Luxury Suite',
      location: 'Indiranagar, Bangalore',
      price: '₹32,000/mo',
      bhk: '2 BHK',
      rating: '4.9',
      tag: 'Verified',
    },
    {
      id: '2',
      title: 'Green Valley Penthouse',
      location: 'Koramangala, Bangalore',
      price: '₹48,000/mo',
      bhk: '3 BHK',
      rating: '4.8',
      tag: 'Furnished',
    },
    {
      id: '3',
      title: 'Zen Urban Studio',
      location: 'HSR Layout, Bangalore',
      price: '₹18,500/mo',
      bhk: '1 RK',
      rating: '4.7',
      tag: 'New',
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safeArea}>
        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeGreeting}>Welcome Back 👋</Text>
            <Text style={styles.headerTitle}>Tenant Dashboard</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => navigation.navigate('Onboarding')}
          >
            <Feather name="log-out" size={20} color="#7C3AED" />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Feather name="search" size={20} color="#94A3B8" style={{ marginRight: 10 }} />
            <TextInput
              placeholder="Search by locality, city or property..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
            />
            <TouchableOpacity style={styles.filterBtn}>
              <Feather name="sliders" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Quick Hero Banner */}
          <LinearGradient
            colors={['#581C87', '#7C3AED', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroBanner}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTag}>ACTIVE SEARCH</Text>
              <Text style={styles.bannerTitle}>Find Verified Rentals With Zero Brokerage</Text>
              <TouchableOpacity style={styles.bannerBtn}>
                <Text style={styles.bannerBtnText}>Explore Now</Text>
              </TouchableOpacity>
            </View>
            <MaterialCommunityIcons
              name="home-city-outline"
              size={64}
              color="rgba(255,255,255,0.25)"
              style={{ position: 'absolute', right: 12, bottom: 12 }}
            />
          </LinearGradient>

          {/* Categories */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Property Categories</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>See all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {categories.map((item, idx) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.categoryCard, idx === 0 && styles.categoryCardActive]}
              >
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={24}
                  color={idx === 0 ? '#FFFFFF' : '#7C3AED'}
                />
                <Text
                  style={[
                    styles.categoryText,
                    idx === 0 && styles.categoryTextActive,
                  ]}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Featured Properties */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recommended For You</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>View all</Text>
            </TouchableOpacity>
          </View>

          {featuredProperties.map((prop) => (
            <View key={prop.id} style={styles.propertyCard}>
              <View style={styles.propertyHeader}>
                <View style={styles.tagBadge}>
                  <Text style={styles.tagText}>{prop.tag}</Text>
                </View>
                <View style={styles.ratingBadge}>
                  <Ionicons name="star" size={14} color="#F59E0B" />
                  <Text style={styles.ratingText}>{prop.rating}</Text>
                </View>
              </View>

              <Text style={styles.propertyTitle}>{prop.title}</Text>
              <View style={styles.locationRow}>
                <Feather name="map-pin" size={14} color="#94A3B8" />
                <Text style={styles.locationText}>{prop.location}</Text>
              </View>

              <View style={styles.propertyFooter}>
                <View>
                  <Text style={styles.propertyPrice}>{prop.price}</Text>
                  <Text style={styles.bhkText}>{prop.bhk}</Text>
                </View>
                <TouchableOpacity style={styles.viewDetailBtn}>
                  <Text style={styles.viewDetailText}>View Details</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

