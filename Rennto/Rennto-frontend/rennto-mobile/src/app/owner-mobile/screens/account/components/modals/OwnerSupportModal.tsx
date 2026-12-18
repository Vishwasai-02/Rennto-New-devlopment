import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, Modal, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppConfig from "../../../../../../config/app.config";
import { supportApi } from "../../../../../../services/api/supportApi";
import styles from "../../OwnerAccountScreen.styles";

export interface OwnerSupportModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenChat: () => void;
  t: (key: string) => string;
}

export const OwnerSupportModal: React.FC<OwnerSupportModalProps> = ({
  visible,
  onClose,
  onOpenChat,
  t,
}) => {
  const [supportPhone, setSupportPhone] = useState<string | null>(
    AppConfig.supportPhone ? AppConfig.supportPhone : null
  );

  useEffect(() => {
    if (!visible) return;
    let active = true;
    supportApi
      .getConfig()
      .then((res) => {
        if (!active) return;
        const cfg = res?.data?.data;
        if (cfg) {
          setSupportPhone(cfg.phoneAvailable && cfg.supportPhone ? cfg.supportPhone : null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const openChatSupport = () => {
    onClose();
    setTimeout(() => {
      onOpenChat();
    }, 180);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={[styles.modalContent, styles.supportSheetContent]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t("support") || "Support"}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>
          <Text style={styles.supportSubtitle}>
            Get assistance with your property, tenants, or payouts.
          </Text>

          <TouchableOpacity
            style={styles.supportOptionBtn}
            activeOpacity={0.78}
            onPress={openChatSupport}
          >
            <View style={[styles.optionIcon, styles.optionIconBlue]}>
              <Ionicons name="chatbubble-ellipses-outline" size={22} color="#2563EB" />
            </View>
            <View style={styles.supportOptionTextCol}>
              <Text style={styles.supportOptionTitle}>Chat with Support Agent</Text>
              <Text style={styles.supportOptionSub}>Option-based instant support assistant</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </TouchableOpacity>

          {supportPhone ? (
            <TouchableOpacity
              style={styles.supportOptionBtn}
              activeOpacity={0.78}
              onPress={() => Linking.openURL(`tel:${supportPhone}`).catch(() => {})}
            >
              <View style={[styles.optionIcon, styles.optionIconGreen]}>
                <Ionicons name="call-outline" size={22} color="#059669" />
              </View>
              <View style={styles.supportOptionTextCol}>
                <Text style={styles.supportOptionTitle}>Call Helpline</Text>
                <Text style={styles.supportOptionSub}>{supportPhone}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.supportOptionBtn}
              activeOpacity={0.78}
              onPress={openChatSupport}
            >
              <View style={[styles.optionIcon, styles.optionIconGreen]}>
                <Ionicons name="document-text-outline" size={22} color="#059669" />
              </View>
              <View style={styles.supportOptionTextCol}>
                <Text style={styles.supportOptionTitle}>Submit Support Ticket</Text>
                <Text style={styles.supportOptionSub}>Phone helpline unavailable • Raise a ticket</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.supportOptionBtn}
            activeOpacity={0.78}
            onPress={() =>
              Linking.openURL(`mailto:${AppConfig.supportEmail}`).catch(() => { })
            }
          >
            <View style={[styles.optionIcon, styles.optionIconBlue]}>
              <Ionicons name="mail-outline" size={22} color="#0284C7" />
            </View>
            <View style={styles.supportOptionTextCol}>
              <Text style={styles.supportOptionTitle}>Email Support</Text>
              <Text style={styles.supportOptionSub}>{AppConfig.supportEmail}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.modalCancelBtn} onPress={onClose}>
            <Text style={styles.modalCancelText}>{t("close") || "Close"}</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default OwnerSupportModal;
