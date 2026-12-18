import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { styles as s } from './TenantHomeScreen.styles';
import { CategoryType } from '../types';
import { CATEGORIES } from './categories.data';
import { useLanguage } from '../../../../../utils/LanguageContext';

export interface CategorySectionProps {
  selectedCategory: CategoryType;
  onSelectCategory: (category: CategoryType) => void;
}

export function CategorySection({
  selectedCategory,
  onSelectCategory,
}: CategorySectionProps) {
  const { t } = useLanguage();

  const getCategoryLabel = (key: string, defaultLabel: string) => {
    if (key === 'Hostel') return t('cat_hostels') || defaultLabel;
    if (key === 'Apartment') return t('cat_apartments') || defaultLabel;
    if (key === 'Commercial') return t('cat_commercial') || defaultLabel;
    return defaultLabel;
  };

  return (
    <View style={s.categoriesSection}>
      <Text style={s.sectionTitle}>{t('explore_categories') || 'Explore by Categories'}</Text>
      <View style={s.categoriesRow}>
        {CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[
                s.categoryCard,
                cat.cardStyle,
                isSelected && s.categoryCardActive,
              ]}
              activeOpacity={0.85}
              onPress={() => onSelectCategory(isSelected ? 'All' : cat.key)}
            >
              {cat.isComingSoon && (
                <View style={s.categoryComingSoonBadge}>
                  <Text style={s.categoryComingSoonText}>Soon</Text>
                </View>
              )}
              <View style={s.categoryImageWrap}>
                <Image
                  source={cat.image}
                  style={[s.categoryImage, cat.imageStyle]}
                  resizeMode="contain"
                />
              </View>
              <Text
                style={s.categoryLabel}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {getCategoryLabel(cat.key, cat.label)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
