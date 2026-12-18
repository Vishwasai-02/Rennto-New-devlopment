import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { formatAndValidateId } from '../../../validation/idValidation';
import { useLanguage } from '../../../utils/LanguageContext';

interface RegisterStepperProps {
  currentStep: 1 | 2 | 3;
  setCurrentStep: (step: 1 | 2 | 3) => void;
  ownerName: string;
  selectedIdType: string;
  idNumber: string;
  selectedStayType: string;
  location: string;
  onInvalidNext: () => void;
}

export function RegisterStepper({
  currentStep,
  setCurrentStep,
  ownerName,
  selectedIdType,
  idNumber,
  selectedStayType,
  location,
  onInvalidNext,
}: RegisterStepperProps) {
  const { t } = useLanguage();
  return (
    <View style={styles.stepperContainer}>
      <Pressable onPress={() => setCurrentStep(1)} style={styles.stepItem}>
        <View
          style={
            currentStep === 2
              ? styles.stepCircleCompleted
              : styles.stepCircleActive
          }
        >
          {currentStep === 2 ? (
            <Ionicons name="checkmark" size={20} color="#FFFFFF" />
          ) : (
            <Feather name="user" size={19} color="#FFFFFF" />
          )}
        </View>
        <Text
          style={
            currentStep === 2
              ? styles.stepLabelSuccess
              : styles.stepLabelActive
          }
        >
          {t('owner_info')}
        </Text>
      </Pressable>

      <View
        style={
          currentStep === 2
            ? styles.stepDividerCompleted
            : styles.stepDivider
        }
      />

      <Pressable
        onPress={() => {
          const idCheck = formatAndValidateId(selectedIdType, idNumber);
          if (
            ownerName.trim() &&
            selectedIdType &&
            idCheck.isValid &&
            selectedStayType &&
            location.trim()
          ) {
            setCurrentStep(2);
          } else {
            onInvalidNext();
          }
        }}
        style={styles.stepItem}
      >
        <View
          style={
            currentStep === 2
              ? styles.stepCircleBlue
              : styles.stepCircleInactive
          }
        >
          <Ionicons
            name="home"
            size={19}
            color={currentStep === 2 ? '#FFFFFF' : colors.iconInactive}
          />
        </View>
        <Text
          style={
            currentStep === 2
              ? styles.stepLabelBlue
              : styles.stepLabelInactive
          }
        >
          {t('floor_layout')}
        </Text>
      </Pressable>
    </View>
  );
}

