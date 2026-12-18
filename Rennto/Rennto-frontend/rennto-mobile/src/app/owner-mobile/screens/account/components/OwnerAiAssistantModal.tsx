import React from "react";
import { View, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialIcons } from "@expo/vector-icons";
import styles from "../OwnerAccountScreen.styles";

interface OwnerAiAssistantModalProps {
  onOpenSupport?: () => void;
  showAiModal?: boolean;
  setShowAiModal?: (show: boolean) => void;
  aiPan?: any;
  aiPanResponder?: any;
  aiMessages?: any[];
  aiInputText?: string;
  setAiInputText?: (text: string) => void;
  handleSendAiMessage?: () => void;
  t: (key: string) => string;
}

export const OwnerAiAssistantModal: React.FC<OwnerAiAssistantModalProps> = ({
  onOpenSupport,
  setShowAiModal,
}) => {
  const handlePress = () => {
    if (onOpenSupport) {
      onOpenSupport();
      return;
    }
    setShowAiModal?.(true);
  };

  return (
    <View style={styles.aiFab}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handlePress}
        style={styles.aiFabTouchable}
        accessibilityLabel="Chat with Rennto Support"
      >
        <LinearGradient
          colors={["#2563EB", "#059669"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.aiFabGradient}
        >
          <MaterialIcons name="support-agent" size={26} color="#FFF" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

export default OwnerAiAssistantModal;
