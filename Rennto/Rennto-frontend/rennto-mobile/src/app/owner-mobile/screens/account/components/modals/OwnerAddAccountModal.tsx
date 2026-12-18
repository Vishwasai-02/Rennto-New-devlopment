import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import styles from "../../OwnerAccountScreen.styles";
import { useLanguage } from "../../../../../../utils/LanguageContext";
import { useOwnerAddAccount } from "./useOwnerAddAccount";

export interface OwnerAddAccountModalProps {
  visible: boolean;
  onClose: () => void;
  navigation: any;
  editableOwner: any;
  onPropertyLoggedIn?: () => Promise<void>;
  t?: (key: string) => string;
}

export const OwnerAddAccountModal: React.FC<OwnerAddAccountModalProps> = ({
  visible,
  onClose,
  navigation,
  editableOwner,
  onPropertyLoggedIn,
  t: propT,
}) => {
  const { t: ctxT } = useLanguage();
  const tr = (key: any, params?: Record<string, string>) => {
    if (params) return ctxT(key, params);
    return ctxT(key);
  };
  const {
    step,
    setStep,
    phone,
    setPhone,
    otp,
    focusedOtpIndex,
    setFocusedOtpIndex,
    isLoading,
    countdown,
    otpRefs,
    handleClose,
    handleSendOtp,
    handleResendOtp,
    handleOtpChange,
    handleOtpKeyPress,
    handleVerifyOtp,
  } = useOwnerAddAccount({
    onClose,
    navigation,
    editableOwner,
    onPropertyLoggedIn,
    t: propT,
  });

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.customModalOverlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableOpacity
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          activeOpacity={1}
          onPress={handleClose}
        />
        <View style={styles.customModalContainer}>
          <LinearGradient
            colors={["#6C2BD9", "#7C3AED", "#8B5CF6"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.customModalHeader}
          >
            {step !== "OPTIONS" ? (
              <View style={styles.customModalHeaderNavRow}>
                <TouchableOpacity
                  style={styles.customModalHeaderNavBtn}
                  onPress={() => setStep(step === "OTP" ? "PHONE" : "OPTIONS")}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="arrow-back" size={20} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.customModalNavTitle} numberOfLines={2}>
                  {step === "PHONE"
                    ? tr("login_existing_property")
                    : tr("verify_otp_title")}
                </Text>
                <TouchableOpacity
                  style={styles.customModalHeaderNavBtn}
                  onPress={handleClose}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color="#FFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.customModalIconContainer}>
                  <Ionicons name="business" size={32} color="#FFF" />
                </View>
                <Text style={styles.customModalTitle}>
                  {tr("add_extra_property")}
                </Text>
              </>
            )}

            <Text style={styles.customModalSubtitle}>
              {step === "OPTIONS"
                ? tr("choose_property_account_proceed")
                : step === "PHONE"
                ? tr("enter_registered_10_digit_mobile")
                : tr("enter_4_digit_code_sent", { phone })}
            </Text>
          </LinearGradient>

          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.customModalContent}
          >
            {step === "OPTIONS" && (
              <>
                {/* 1st Option: Login Existing Property */}
                <TouchableOpacity
                  style={styles.customModalOptionBtn}
                  activeOpacity={0.75}
                  onPress={() => setStep("PHONE")}
                >
                  <LinearGradient colors={["#EFF6FF", "#DBEAFE"]} style={styles.customModalOptionIconBg}>
                    <Ionicons name="log-in-outline" size={24} color="#2563EB" />
                  </LinearGradient>
                  <View style={styles.customModalOptionTextContainer}>
                    <Text style={styles.customModalOptionTitle}>
                      {tr("login_existing_property")}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </TouchableOpacity>

                {/* 2nd Option: Add New Property */}
                <TouchableOpacity
                  style={styles.customModalOptionBtn}
                  activeOpacity={0.75}
                  onPress={() => {
                    handleClose();
                    setTimeout(() => {
                      navigation.navigate("OwnerRegistration", {
                        initialStep: 1,
                        phone: editableOwner?.phone,
                        name: editableOwner?.name,
                        isAddingAccount: true,
                      });
                    }, 250);
                  }}
                >
                  <LinearGradient colors={["#F0FDF4", "#DCFCE7"]} style={styles.customModalOptionIconBg}>
                    <Ionicons name="add-circle" size={24} color="#10B981" />
                  </LinearGradient>
                  <View style={styles.customModalOptionTextContainer}>
                    <Text style={styles.customModalOptionTitle}>{tr("add_new_property")}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.customModalCancelBtn} onPress={handleClose}>
                  <Text style={styles.customModalCancelText}>{tr("cancel")}</Text>
                </TouchableOpacity>
              </>
            )}

            {step === "PHONE" && (
              <>
                <Text style={styles.customModalInputLabel}>{tr("mobile_number_label")}</Text>
                <View style={styles.customModalPhoneContainer}>
                  <View style={styles.customModalPhonePrefix}>
                    <Ionicons name="phone-portrait-outline" size={18} color="#7C3AED" />
                    <Text style={styles.customModalPhonePrefixText}>+91</Text>
                  </View>
                  <TextInput
                    style={styles.customModalPhoneInput}
                    placeholder={tr("enter_10_digit_number")}
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    maxLength={10}
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/\D/g, ""))}
                    autoFocus
                  />
                  {phone.length > 0 && (
                    <TouchableOpacity onPress={() => setPhone("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name="close-circle" size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.customModalSubmitBtn, phone.length !== 10 && { opacity: 0.6 }]}
                  disabled={isLoading || phone.length !== 10}
                  onPress={handleSendOtp}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={["#6C2BD9", "#7C3AED"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.customModalSubmitBtnGradient}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Text style={styles.customModalSubmitBtnText}>{tr("send_otp")}</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.customModalBackNavBtn}
                  onPress={() => setStep("OPTIONS")}
                >
                  <Text style={styles.customModalBackNavText}>{tr("back_to_options")}</Text>
                </TouchableOpacity>
              </>
            )}

            {step === "OTP" && (
              <>
                <Text style={styles.customModalInputLabel}>{tr("verification_code_label")}</Text>
                <View style={styles.customModalOtpRow}>
                  {otp.map((digit, idx) => {
                    const isFilled = Boolean(digit);
                    const isFocused = focusedOtpIndex === idx;
                    return (
                      <TextInput
                        key={idx}
                        ref={(ref) => {
                          otpRefs.current[idx] = ref;
                        }}
                        style={[
                          styles.customModalOtpBox,
                          isFilled && styles.customModalOtpBoxFilled,
                          isFocused && styles.customModalOtpBoxFocused,
                        ]}
                        value={digit}
                        onChangeText={(t) => handleOtpChange(t, idx)}
                        onKeyPress={(e) => handleOtpKeyPress(e, idx)}
                        onFocus={() => setFocusedOtpIndex(idx)}
                        onBlur={() => setFocusedOtpIndex(null)}
                        keyboardType="number-pad"
                        maxLength={1}
                        selectTextOnFocus
                      />
                    );
                  })}
                </View>

                <View style={styles.customModalResendRow}>
                  <TouchableOpacity onPress={() => setStep("PHONE")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Text style={styles.customModalChangePhoneText}>{tr("change_number")}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleResendOtp}
                    disabled={countdown > 0 || isLoading}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text
                      style={[
                        styles.customModalResendText,
                        countdown > 0 && styles.customModalResendTextDisabled,
                      ]}
                    >
                      {countdown > 0 ? tr("resend_in_seconds", { seconds: String(countdown) }) : tr("resend_otp")}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.customModalSubmitBtn, otp.join("").length !== 4 && { opacity: 0.6 }]}
                  disabled={isLoading || otp.join("").length !== 4}
                  onPress={handleVerifyOtp}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={["#6C2BD9", "#7C3AED"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.customModalSubmitBtnGradient}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Text style={styles.customModalSubmitBtnText}>
                        {tr("verify_login_existing_property")}
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.customModalBackNavBtn}
                  onPress={() => setStep("PHONE")}
                >
                  <Text style={styles.customModalBackNavText}>{tr("back")}</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default OwnerAddAccountModal;
