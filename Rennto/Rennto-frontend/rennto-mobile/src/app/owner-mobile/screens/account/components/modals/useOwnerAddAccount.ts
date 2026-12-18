import { useState, useRef, useEffect } from "react";
import { Alert } from "react-native";
import { mockAuthService } from "../../../../../../services/auth/mockAuthService";
import { useOwnerAccount } from "../../../../../../context/OwnerAccountContext";
import { useLanguage } from "../../../../../../utils/LanguageContext";
import {
  cleanPhoneNumber,
  snapshotActiveOwnerAccount,
  verifyAndLoginOwnerAccount,
  OwnerAccountSnapshotResult,
} from "./ownerAddAccountHelpers";

export type { OwnerAccountSnapshotResult };
export {
  cleanPhoneNumber,
  snapshotActiveOwnerAccount,
  verifyAndLoginOwnerAccount,
};

export interface UseOwnerAddAccountProps {
  onClose: () => void;
  navigation: any;
  editableOwner: any;
  onPropertyLoggedIn?: () => Promise<void>;
  t?: (key: string) => string;
}

export function useOwnerAddAccount({
  onClose,
  navigation,
  editableOwner,
  onPropertyLoggedIn,
  t,
}: UseOwnerAddAccountProps) {
  const { t: ctxT } = useLanguage();
  const tr = (key: any, params?: Record<string, string | number>) => {
    if (params) return ctxT(key, params);
    return ctxT(key);
  };
  void t;
  const [step, setStep] = useState<"OPTIONS" | "PHONE" | "OTP">("OPTIONS");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [focusedOtpIndex, setFocusedOtpIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const { accounts, switchAccount } = useOwnerAccount();

  const otpRefs = useRef<(any | null)[]>([]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [countdown]);

  const handleClose = () => {
    setStep("OPTIONS");
    setPhone("");
    setOtp(["", "", "", ""]);
    setIsLoading(false);
    setCountdown(0);
    onClose();
  };

  const sendOtpDirect = async (cleanPhone: string) => {
    setIsLoading(true);
    try {
      await mockAuthService.requestOtp(cleanPhone);
      setCountdown(30);
      setStep("OTP");
      setOtp(["", "", "", ""]);
      setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 250);
      Alert.alert(
        tr("otp_sent_title"),
        tr("otp_sent_4_digit_msg", { phone: cleanPhone })
      );
    } catch (err: any) {
      Alert.alert(tr("error"), err.message || tr("otp_send_failed_msg"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async () => {
    const cleanPhone = cleanPhoneNumber(phone.trim());
    if (cleanPhone.length !== 10) {
      Alert.alert(
        tr("invalid_phone"),
        tr("enter_valid_10_digit_mobile")
      );
      return;
    }

    const currentActivePhone = editableOwner?.phone
      ? cleanPhoneNumber(editableOwner.phone)
      : "";
    if (currentActivePhone && currentActivePhone === cleanPhone) {
      Alert.alert(
        tr("already_active_property_title"),
        tr("already_logged_into_property_msg"),
        [
          { text: tr("change_number"), style: "cancel" },
          { text: tr("continue_btn"), onPress: () => sendOtpDirect(cleanPhone) },
        ]
      );
      return;
    }

    const existingAcc = (Array.isArray(accounts) ? accounts : []).find(
      (a) => cleanPhoneNumber(a?.phone) === cleanPhone
    );
    if (existingAcc) {
      Alert.alert(
        tr("account_already_logged_in_title"),
        tr("account_already_added_msg", {
          property: existingAcc.property_name || `+91 ${cleanPhone}`,
        }),
        [
          { text: tr("verify_otp_again"), onPress: () => sendOtpDirect(cleanPhone) },
          {
            text: tr("switch_now"),
            onPress: async () => {
              setIsLoading(true);
              try {
                const res = await switchAccount(existingAcc.id);
                if (res.success) {
                  await onPropertyLoggedIn?.();
                  handleClose();
                } else {
                  Alert.alert(tr("error"), res.error || tr("unable_to_switch_account"));
                }
              } finally {
                setIsLoading(false);
              }
            },
          },
        ]
      );
      return;
    }

    await sendOtpDirect(cleanPhone);
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || isLoading) return;
    setIsLoading(true);
    const cleanPhone = cleanPhoneNumber(phone.trim());
    try {
      await mockAuthService.requestOtp(cleanPhone);
      setCountdown(30);
      Alert.alert(
        tr("otp_resent_title"),
        tr("otp_resent_new_code_msg", { phone: cleanPhone })
      );
    } catch (err: any) {
      Alert.alert(tr("error"), err.message || tr("failed_to_resend_otp"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const cleaned = text.replace(/\D/g, "");
    if (cleaned.length > 1) {
      const digits = cleaned.slice(0, 4).split("");
      const updated = [...otp];
      digits.forEach((d, i) => {
        updated[i] = d;
      });
      setOtp(updated);
      const nextIdx = Math.min(digits.length, 3);
      otpRefs.current[nextIdx]?.focus();
      return;
    }

    const digit = cleaned.slice(-1);
    const updated = [...otp];
    updated[index] = digit;
    setOtp(updated);

    if (digit && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const cleanPhone = cleanPhoneNumber(phone.trim());
    const enteredOtp = otp.join("").trim();
    if (enteredOtp.length !== 4) {
      Alert.alert(tr("incomplete_otp"), tr("enter_complete_4_digit_code"));
      return;
    }

    setIsLoading(true);
    try {
      await verifyAndLoginOwnerAccount({
        cleanPhone,
        enteredOtp,
        editableOwner,
        navigation,
        onCloseModal: handleClose,
        onPropertyLoggedIn,
        setIsLoading,
        t: tr,
      });
    } catch (err: any) {
      console.error("Owner property login error:", err);
      Alert.alert(tr("error"), err.message || tr("failed_login_property"));
      setIsLoading(false);
    }
  };

  return {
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
  };
}
