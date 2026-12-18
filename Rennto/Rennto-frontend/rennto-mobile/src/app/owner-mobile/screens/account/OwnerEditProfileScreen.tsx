import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FocusAwareStatusBar } from "../../../../components/common/FocusAwareStatusBar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import COLORS from "../../../../theme/colors";
import { useLanguage } from "../../../../utils/LanguageContext";
import styles from "./OwnerEditProfileScreen.styles";
import { isValidImageUri } from "./hooks/ownerAccountUtils";
import { useOwnerEditProfile } from "./useOwnerEditProfile";

export default function OwnerEditProfileScreen({ navigation }: any) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === "android" ? StatusBar.currentHeight || 24 : 44);
  const {
    isReadOnly,
    loading,
    saving,
    isScrolled,
    setIsScrolled,
    imageLoading,
    setImageLoading,
    ownerData,
    setOwnerData,
    showImageOptions,
    handleSave,
  } = useOwnerEditProfile(navigation);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: "white" }]}>
        <StatusBar barStyle="dark-content" />
        <View style={{ height: statusBarHeight, backgroundColor: "#FFFFFF", width: "100%" }} />
        <ActivityIndicator size="large" color={COLORS.PRIMARY} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "white", paddingLeft: insets.left, paddingRight: insets.right }}>
      <FocusAwareStatusBar barStyle="dark-content" />
      
      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in white screen theme (#FFFFFF) */}
      {isScrolled && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: "#FFFFFF",
            zIndex: 1000,
            borderBottomWidth: 1,
            borderBottomColor: "#F3F4F6",
          }}
        />
      )}

      {/* Fixed Header */}
      <View style={[styles.header, { backgroundColor: "#FFFFFF", zIndex: 999, paddingTop: statusBarHeight + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.TEXT_PRIMARY} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('edit_profile')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAwareScrollView
        style={{ flex: 1, backgroundColor: 'white' }}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 10 && !isScrolled) {
            setIsScrolled(true);
          } else if (y <= 10 && isScrolled) {
            setIsScrolled(false);
          }
        }}
        enableOnAndroid={true}
        enableAutomaticScroll={true}
        extraScrollHeight={Platform.OS === 'android' ? 100 : 20}
        extraHeight={120}
        bounces={false}
        overScrollMode="never"
      >
        {/* PROFILE IMAGE SECTION */}
        <View style={styles.imageSection}>
          <TouchableOpacity style={[styles.avatarWrapper, isReadOnly && { opacity: 0.6 }]} onPress={isReadOnly ? () => Alert.alert(t('maintenance_mode_title'), t('maintenance_readonly_action_msg')) : showImageOptions} activeOpacity={0.8}>
            {isValidImageUri(ownerData.image) ? (
              <View style={{ width: 100, height: 100, borderRadius: 50, overflow: 'hidden' }}>
                {/* Show default profile icon beneath image while loading */}
                <View style={[styles.avatarPlaceholder, { position: 'absolute', top: 0, left: 0 }]}>
                  <Ionicons name="person" size={46} color={COLORS.PRIMARY} />
                </View>
                <Image
                  source={{ uri: ownerData.image }}
                  style={[styles.avatar, { opacity: imageLoading ? 0 : 1 }]}
                  onLoadStart={() => setImageLoading(true)}
                  onLoadEnd={() => setImageLoading(false)}
                  onError={() => {
                    setImageLoading(false);
                    setOwnerData((prev) => ({ ...prev, image: "" }));
                  }}
                />
              </View>
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={46} color={COLORS.PRIMARY} />
              </View>
            )}
            <View style={styles.editBadge}>
              <Ionicons name="camera" size={18} color="white" />
            </View>
          </TouchableOpacity>
          <Text style={styles.changePhotoText}>{t('tap_to_change_photo')}</Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('full_name')}</Text>
          <TextInput
            style={styles.input}
            value={ownerData.name}
            onChangeText={(text) => setOwnerData({ ...ownerData, name: text })}
            placeholder={t('enter_your_name')}
            placeholderTextColor={COLORS.TEXT_LIGHT}
            returnKeyType="next"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('property_name')}</Text>
          <TextInput
            style={styles.input}
            value={ownerData.property_name}
            onChangeText={(text) => setOwnerData({ ...ownerData, property_name: text })}
            placeholder={t('enter_property_name')}
            placeholderTextColor={COLORS.TEXT_LIGHT}
            returnKeyType="next"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('location_area_label')}</Text>
          <TextInput
            style={styles.input}
            value={ownerData.area}
            onChangeText={(text) => setOwnerData({ ...ownerData, area: text })}
            placeholder={t('enter_area')}
            placeholderTextColor={COLORS.TEXT_LIGHT}
            returnKeyType="done"
          />
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, isReadOnly && { opacity: 0.5 }]}
          onPress={handleSave}
          disabled={saving || isReadOnly}
        >
          {saving ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.saveBtnText}>
              {isReadOnly ? t('unavailable_during_maintenance') : t('save_changes')}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => navigation.goBack()}
          disabled={saving}
        >
          <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </View>
  );
}
