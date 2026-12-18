import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import AppConfig from '../../config/app.config';
import { FocusAwareStatusBar } from '../../components/common/FocusAwareStatusBar';
import { useOwnerAccount } from '../../context/OwnerAccountContext';
import { ASSET_REGISTRY } from '../../infrastructure/assets/assetRegistry';
import { tenantApi } from '../../services/api/tenantApi';
import { tokenStorage } from '../../services/storage/tokenStorage';
import {
  supportApi,
  SupportCatalogCategory,
  SupportOption,
  SupportScreenPayload,
  SupportSubOption,
  SupportUserContext,
  SupportUserType,
} from '../../services/api/supportApi';
import { buildScreenFromCatalog, INITIAL_WELCOME_MESSAGE } from './supportCatalog';
import {
  CATEGORY_TO_AGENT_AVATAR,
  SupportAgentAvatarByKey,
  SupportAgentAvatarKey,
  SupportAvatarFour,
  SupportAvatarOne,
  SupportAvatarThree,
  SupportAvatarTwo,
} from './SupportPersonAvatars';
import styles from './SupportCenterScreen.styles';

type AssistantAvatarType = 'logo' | SupportAgentAvatarKey;

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user' | 'emergency';
  text: string;
  avatarKey?: AssistantAvatarType;
}

interface ActiveOptionItem extends SupportOption {
  variant?: 'chip' | 'purple' | 'green';
}

interface FlowCursor {
  screen: string;
  userType?: SupportUserType;
  categoryId?: string;
  categoryLabel?: string;
  questionId?: string;
  questionLabel?: string;
  applicableFields?: string[];
  subOptions?: SupportSubOption[];
  selectedPropertyId?: string;
  selectedBookingId?: string;
  selectedTransactionRef?: string;
  selectedSubOptionId?: string;
  selectedSubOptionLabel?: string;
}

const OPTION_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  person: 'person-outline',
  business: 'business-outline',
  search: 'search-outline',
  'calendar-check': 'calendar-outline',
  wallet: 'wallet-outline',
  'shield-check': 'shield-checkmark-outline',
  'alert-triangle': 'warning-outline',
  building: 'home-outline',
  'file-check': 'document-text-outline',
  users: 'people-outline',
  settings: 'settings-outline',
  call: 'call-outline',
  'document-text': 'document-text-outline',
};

function formatTodayBadge(): string {
  try {
    return new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Today';
  }
}

function AssistantAvatarBadge({ avatarKey }: { avatarKey?: AssistantAvatarType }) {
  if (avatarKey && avatarKey !== 'logo') {
    return (
      <View style={styles.msgAvatar}>
        <SupportAgentAvatarByKey avatarKey={avatarKey} size={28} />
      </View>
    );
  }
  return (
    <View style={styles.msgAvatar}>
      <Image
        source={ASSET_REGISTRY.rennto_icon}
        style={styles.msgAvatarLogo}
        resizeMode="contain"
      />
    </View>
  );
}

function TypingIndicatorBubble({ avatarKey }: { avatarKey?: AssistantAvatarType }) {
  const dot1 = useRef(new Animated.Value(0.35)).current;
  const dot2 = useRef(new Animated.Value(0.35)).current;
  const dot3 = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const pulse = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.35, duration: 280, useNativeDriver: true }),
        ])
      );
    const a1 = pulse(dot1, 0);
    const a2 = pulse(dot2, 140);
    const a3 = pulse(dot3, 280);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={styles.typingRow}>
      <AssistantAvatarBadge avatarKey={avatarKey} />
      <View style={styles.typingBubble}>
        <Animated.View style={[styles.typingDot, { opacity: dot1 }]} />
        <Animated.View style={[styles.typingDot, { opacity: dot2 }]} />
        <Animated.View style={[styles.typingDot, { opacity: dot3 }]} />
      </View>
    </View>
  );
}

export function SupportCenterScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { selectedAccount } = useOwnerAccount();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const msgCounterRef = useRef(1);

  const paramUserType: SupportUserType | undefined =
    route?.params?.userType === 'owner' || route?.params?.userType === 'tenant'
      ? route.params.userType
      : undefined;

  const dateLabel = useMemo(() => formatTodayBadge(), []);

  const nextId = () => {
    msgCounterRef.current += 1;
    return `msg_${msgCounterRef.current}_${Date.now()}`;
  };

  const [lockedUserType, setLockedUserType] = useState<SupportUserType | undefined>(paramUserType);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeOptions, setActiveOptions] = useState<ActiveOptionItem[]>([]);
  const [isTyping, setIsTyping] = useState(true);
  const [cursor, setCursor] = useState<FlowCursor>({
    screen: paramUserType ? 'category_selection' : 'user_type_selection',
    userType: paramUserType,
  });
  const [configuredPhone, setConfiguredPhone] = useState<string | null>(
    AppConfig.supportPhone ? AppConfig.supportPhone : null
  );
  const [catalog, setCatalog] = useState<{
    tenant?: SupportCatalogCategory[];
    owner?: SupportCatalogCategory[];
  } | null>(null);
  const [userContext, setUserContext] = useState<SupportUserContext | null>(null);
  const [userProfileImage, setUserProfileImage] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>('');
  const [activeAssistantAvatar, setActiveAssistantAvatar] = useState<AssistantAvatarType>('logo');

  const topPad = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const bottomPad = Math.max(insets.bottom, 12);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeOptions, isTyping, scrollToBottom]);

  const mapOptionsFromPayload = useCallback(
    (payload: SupportScreenPayload, resolvedRole?: SupportUserType): ActiveOptionItem[] => {
      const mappedOptions: ActiveOptionItem[] = (payload.options || []).map((opt) => {
        let variant: ActiveOptionItem['variant'] = 'chip';
        if (opt.action === 'dial_phone') {
          variant = 'green';
        } else if (opt.action === 'confirm_submit_ticket') {
          variant = 'purple';
        }
        return { ...opt, variant };
      });

      const backOpt = payload.backOption || payload.back_option;
      const hideBackToRoleSelection =
        Boolean(resolvedRole) && payload.screen === 'category_selection';

      if (
        !hideBackToRoleSelection &&
        backOpt &&
        !mappedOptions.some((o) => o.id === backOpt.id || o.action === backOpt.action)
      ) {
        mappedOptions.push({ ...backOpt, variant: 'chip' });
      }
      return mappedOptions;
    },
    []
  );

  // Detect logged-in user role and boot directly into their support categories
  useEffect(() => {
    let active = true;
    (async () => {
      let resolvedRole: SupportUserType | undefined = paramUserType;
      if (!resolvedRole) {
        try {
          const activeRole = await tokenStorage.getActiveRole();
          if (activeRole === 'OWNER') resolvedRole = 'owner';
          else if (activeRole === 'TENANT') resolvedRole = 'tenant';
        } catch {
          // Ignore storage error
        }
      }

      if (!active) return;
      if (resolvedRole) {
        setLockedUserType(resolvedRole);
      }

      const [cfgRes, catRes] = await Promise.all([
        supportApi.getConfig(resolvedRole).catch(() => null),
        supportApi.getCatalog(resolvedRole).catch(() => null),
      ]);

      if (!active) return;

      const loadedCatalog = catRes?.data?.data || null;
      if (loadedCatalog) {
        setCatalog(loadedCatalog);
      }

      const cfg = cfgRes?.data?.data;
      if (cfg) {
        setConfiguredPhone(cfg.phoneAvailable && cfg.supportPhone ? cfg.supportPhone : null);
      }

      const initialPayload =
        cfg?.initialScreen ||
        buildScreenFromCatalog({
          action: resolvedRole ? 'select_user_type' : 'init',
          userType: resolvedRole,
          catalog: loadedCatalog,
        });

      const greetingText = resolvedRole
        ? 'Hi! 👋 Welcome to Rennto Support.\n\nHow can I help you today? Please select a category.'
        : initialPayload.message || INITIAL_WELCOME_MESSAGE;

      setIsTyping(false);
      setActiveAssistantAvatar('logo');
      setMessages([{ id: nextId(), sender: 'assistant', text: greetingText, avatarKey: 'logo' }]);
      setActiveOptions(mapOptionsFromPayload(initialPayload, resolvedRole));
      setCursor({
        screen: initialPayload.screen,
        userType: resolvedRole,
      });
    })();

    return () => {
      active = false;
    };
  }, [paramUserType, mapOptionsFromPayload]);

  // Load logged-in user's profile image and name dynamically for chat user bubbles
  useEffect(() => {
    let active = true;
    const isValidImg = (uri?: string | null): uri is string =>
      Boolean(uri && typeof uri === 'string' && /^(https?:\/\/|file:\/\/|content:\/\/|data:image\/|\/)/i.test(uri.trim()));

    (async () => {
      const role = lockedUserType || paramUserType;
      if (role === 'owner') {
        if (isValidImg(selectedAccount?.profileImage)) {
          if (active) setUserProfileImage(selectedAccount!.profileImage!);
        }
        if (selectedAccount?.name || selectedAccount?.owner_name) {
          if (active) setUserDisplayName(selectedAccount.name || selectedAccount.owner_name || '');
        }
        try {
          const rawOwner = await AsyncStorage.getItem('@owner_user');
          if (rawOwner && active) {
            const parsed = JSON.parse(rawOwner);
            if (!selectedAccount?.profileImage && isValidImg(parsed?.profileImage || parsed?.profile_image)) {
              setUserProfileImage(parsed.profileImage || parsed.profile_image);
            }
            if (!selectedAccount?.name && (parsed?.fullName || parsed?.name)) {
              setUserDisplayName(parsed.fullName || parsed.name);
            }
          }
        } catch {
          // Ignore malformed storage
        }
        return;
      }

      try {
        const [cachedImg, cachedProfile, storedName] = await Promise.all([
          AsyncStorage.getItem('@tenant_profile_image'),
          AsyncStorage.getItem('@tenant_profile_data'),
          AsyncStorage.getItem('tenantName'),
        ]);
        if (!active) return;

        if (isValidImg(cachedImg)) {
          setUserProfileImage(cachedImg);
        }
        if (storedName) {
          setUserDisplayName(storedName);
        }
        if (cachedProfile) {
          try {
            const parsed = JSON.parse(cachedProfile);
            if (!isValidImg(cachedImg) && isValidImg(parsed?.profileImage)) {
              setUserProfileImage(parsed.profileImage);
            }
            if (!storedName && (parsed?.fullName || parsed?.name)) {
              setUserDisplayName(parsed.fullName || parsed.name);
            }
          } catch {
            // Ignore malformed JSON
          }
        }

        const token = await tokenStorage.getAccessToken('TENANT');
        if (token) {
          const res = await tenantApi.getProfile().catch(() => null);
          const data = res?.data?.data;
          if (active && data) {
            if (isValidImg(data.profileImage)) {
              setUserProfileImage(data.profileImage);
            }
            if (data.fullName || data.name) {
              setUserDisplayName(data.fullName || data.name || '');
            }
          }
        }
      } catch {
        // Ignore storage error
      }
    })();

    return () => {
      active = false;
    };
  }, [lockedUserType, paramUserType, selectedAccount]);

  const resolveAvatarForPayload = useCallback(
    (payload: SupportScreenPayload, categoryId?: string): AssistantAvatarType => {
      if (
        payload.screen === 'user_type_selection' ||
        payload.screen === 'category_selection' ||
        payload.screen === 'ticket_submitted'
      ) {
        return 'logo';
      }
      const cat = categoryId || payload.categoryId || payload.category_id;
      if (cat && CATEGORY_TO_AGENT_AVATAR[cat]) {
        return CATEGORY_TO_AGENT_AVATAR[cat];
      }
      return 'agent_1';
    },
    []
  );

  const appendAssistantPayload = useCallback(
    (payload: SupportScreenPayload, nextCursor: FlowCursor, roleLock?: SupportUserType) => {
      const assistantMessages: ChatMessage[] = [];
      const mainText = payload.message || payload.answer || payload.description || '';
      const msgAvatar = resolveAvatarForPayload(payload, nextCursor.categoryId);
      setActiveAssistantAvatar(msgAvatar);

      if (payload.isEmergency && (payload.emergencyNotice || payload.emergency_notice)) {
        assistantMessages.push({
          id: nextId(),
          sender: 'emergency',
          text: String(payload.emergencyNotice || payload.emergency_notice),
          avatarKey: msgAvatar,
        });
      }

      if (mainText) {
        assistantMessages.push({
          id: nextId(),
          sender: 'assistant',
          text: mainText,
          avatarKey: msgAvatar,
        });
      }

      const mappedOptions = mapOptionsFromPayload(payload, roleLock);
      setMessages((prev) => [...prev, ...assistantMessages]);
      setActiveOptions(mappedOptions);
      setCursor(nextCursor);
    },
    [mapOptionsFromPayload, resolveAvatarForPayload]
  );

  const runNavigationStep = useCallback(
    async (params: {
      action: string;
      userType?: SupportUserType;
      categoryId?: string;
      questionId?: string;
      nextCursor: FlowCursor;
    }) => {
      setActiveOptions([]);
      const nextCat = params.categoryId;
      const pendingAvatar: AssistantAvatarType =
        params.action === 'init' ||
        params.action === 'return_help_center' ||
        params.action === 'select_user_type' ||
        params.action === 'back_to_categories'
          ? 'logo'
          : (nextCat && CATEGORY_TO_AGENT_AVATAR[nextCat]) || activeAssistantAvatar;
      setActiveAssistantAvatar(pendingAvatar);
      setIsTyping(true);

      const effectiveUserType = params.userType || lockedUserType;
      const effectiveAction =
        (params.action === 'init' || params.action === 'return_help_center') && effectiveUserType
          ? 'select_user_type'
          : params.action;

      let payload: SupportScreenPayload | null = null;
      try {
        const res = await supportApi.navigate({
          action: effectiveAction,
          userType: effectiveUserType,
          categoryId: params.categoryId,
          questionId: params.questionId,
        });
        payload = res?.data?.data || null;
      } catch {
        payload = buildScreenFromCatalog({
          action: effectiveAction,
          userType: effectiveUserType,
          categoryId: params.categoryId,
          questionId: params.questionId,
          supportPhone: configuredPhone,
          catalog,
        });
      }

      await new Promise((r) => setTimeout(r, 180));
      setIsTyping(false);

      if (payload) {
        if (payload.screen === 'call_support') {
          const available = Boolean(payload.phoneAvailable ?? payload.phone_available);
          const phone = payload.supportPhone ?? payload.support_phone ?? null;
          setConfiguredPhone(available && phone ? phone : null);
        }

        const displayPayload =
          effectiveAction === 'select_user_type' && lockedUserType
            ? {
                ...payload,
                message:
                  'Hi! 👋 Welcome to Rennto Support.\n\nHow can I help you today? Please select a category.',
              }
            : payload;

        appendAssistantPayload(
          displayPayload,
          {
            ...params.nextCursor,
            userType: effectiveUserType,
            screen: payload.screen,
            categoryLabel:
              payload.categoryLabel || payload.category_label || params.nextCursor.categoryLabel,
            questionLabel: payload.question || params.nextCursor.questionLabel,
            applicableFields:
              payload.applicableFields || payload.applicable_fields || params.nextCursor.applicableFields,
            subOptions: payload.subOptions || payload.sub_options || params.nextCursor.subOptions,
          },
          lockedUserType
        );
      }
    },
    [appendAssistantPayload, catalog, configuredPhone, lockedUserType]
  );

  // Step-by-step option-only ticket collection inside the chat thread
  const startTicketStep = useCallback(
    async (baseCursor: FlowCursor, ctx: SupportUserContext | null) => {
      const fields = baseCursor.applicableFields || [];
      const ticketAvatar: AssistantAvatarType =
        (baseCursor.categoryId && CATEGORY_TO_AGENT_AVATAR[baseCursor.categoryId]) || 'agent_2';
      setActiveAssistantAvatar(ticketAvatar);

      if (
        fields.includes('property_id') &&
        baseCursor.selectedPropertyId === undefined &&
        ctx?.properties &&
        ctx.properties.length > 0
      ) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            sender: 'assistant',
            text: 'Select the property related to this issue:',
            avatarKey: ticketAvatar,
          },
        ]);
        setActiveOptions([
          ...ctx.properties.map((p) => ({
            id: p.id,
            label: p.label,
            action: 'ticket_pick_property',
            variant: 'chip' as const,
          })),
          {
            id: '__skip__',
            label: 'Other / Skip',
            action: 'ticket_pick_property',
            variant: 'chip' as const,
          },
          {
            id: 'back_to_contact',
            label: 'Back',
            action: 'escalate_issue',
            variant: 'chip' as const,
          },
        ]);
        setCursor({ ...baseCursor, screen: 'ticket_property_pick' });
        return;
      }

      if (
        fields.includes('booking_id') &&
        baseCursor.selectedBookingId === undefined &&
        ctx?.bookings &&
        ctx.bookings.length > 0
      ) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            sender: 'assistant',
            text: 'Select the booking or request ID (if applicable):',
            avatarKey: ticketAvatar,
          },
        ]);
        setActiveOptions([
          ...ctx.bookings.map((b) => ({
            id: b.id,
            label: b.label,
            action: 'ticket_pick_booking',
            variant: 'chip' as const,
          })),
          {
            id: '__skip__',
            label: 'Other / Skip',
            action: 'ticket_pick_booking',
            variant: 'chip' as const,
          },
          {
            id: 'back_to_contact',
            label: 'Back',
            action: 'escalate_issue',
            variant: 'chip' as const,
          },
        ]);
        setCursor({ ...baseCursor, screen: 'ticket_booking_pick' });
        return;
      }

      if (
        fields.includes('transaction_reference') &&
        baseCursor.selectedTransactionRef === undefined &&
        ctx?.transactions &&
        ctx.transactions.length > 0
      ) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            sender: 'assistant',
            text: 'Select the payment transaction reference (if applicable):',
            avatarKey: ticketAvatar,
          },
        ]);
        setActiveOptions([
          ...ctx.transactions.map((tx) => ({
            id: tx.id,
            label: tx.label,
            action: 'ticket_pick_transaction',
            variant: 'chip' as const,
          })),
          {
            id: '__skip__',
            label: 'Other / Skip',
            action: 'ticket_pick_transaction',
            variant: 'chip' as const,
          },
          {
            id: 'back_to_contact',
            label: 'Back',
            action: 'escalate_issue',
            variant: 'chip' as const,
          },
        ]);
        setCursor({ ...baseCursor, screen: 'ticket_transaction_pick' });
        return;
      }

      const subOpts = baseCursor.subOptions || [];
      if (subOpts.length > 0 && !baseCursor.selectedSubOptionId) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            sender: 'assistant',
            text: 'Please choose the option that best describes your issue:',
            avatarKey: ticketAvatar,
          },
        ]);
        setActiveOptions([
          ...subOpts.map((s) => ({
            id: s.id,
            label: s.label,
            action: 'ticket_pick_reason',
            variant: 'chip' as const,
          })),
          {
            id: 'back_to_contact',
            label: 'Back',
            action: 'escalate_issue',
            variant: 'chip' as const,
          },
        ]);
        setCursor({ ...baseCursor, screen: 'ticket_reason_pick' });
        return;
      }

      const lines = [
        'Please confirm your support ticket details:',
        `• Account Type: ${baseCursor.userType === 'owner' ? 'Property Owner' : 'Tenant'}`,
        `• Category: ${baseCursor.categoryLabel || baseCursor.categoryId}`,
        `• Issue: ${baseCursor.questionLabel || baseCursor.questionId}`,
      ];
      if (baseCursor.selectedSubOptionLabel) {
        lines.push(`• Detail: ${baseCursor.selectedSubOptionLabel}`);
      }
      if (baseCursor.selectedPropertyId) {
        lines.push(`• Property ID: ${baseCursor.selectedPropertyId}`);
      }
      if (baseCursor.selectedBookingId) {
        lines.push(`• Booking ID: ${baseCursor.selectedBookingId}`);
      }
      if (baseCursor.selectedTransactionRef) {
        lines.push(`• Transaction Ref: ${baseCursor.selectedTransactionRef}`);
      }
      if (ctx?.contactPhone) {
        lines.push(`• Contact: ${ctx.contactPhone}`);
      }

      setMessages((prev) => [
        ...prev,
        { id: nextId(), sender: 'assistant', text: lines.join('\n'), avatarKey: ticketAvatar },
      ]);
      setActiveOptions([
        {
          id: 'confirm_submit_ticket',
          label: 'Confirm & Submit Ticket',
          action: 'confirm_submit_ticket',
          variant: 'purple',
        },
        {
          id: 'back_to_contact',
          label: 'Back',
          action: 'escalate_issue',
          variant: 'chip',
        },
      ]);
      setCursor({ ...baseCursor, screen: 'ticket_confirm' });
    },
    []
  );

  const submitTicketToBackend = useCallback(
    async (c: FlowCursor) => {
      if (!c.userType || !c.categoryId || !c.questionId) return;
      setActiveOptions([]);
      setIsTyping(true);

      try {
        const res = await supportApi.createTicket({
          userType: c.userType,
          userId: userContext?.userId || undefined,
          categoryId: c.categoryId,
          issueId: c.questionId,
          propertyId: c.selectedPropertyId || undefined,
          bookingId: c.selectedBookingId || undefined,
          transactionReference: c.selectedTransactionRef || undefined,
          contactName: userContext?.contactName || undefined,
          contactPhone: userContext?.contactPhone || undefined,
          issueOptionId: c.selectedSubOptionId || undefined,
          issueDescription: c.selectedSubOptionLabel || c.questionLabel || undefined,
        });

        const record = res?.data?.data;
        setIsTyping(false);

        if (!record?.ticketReference) {
          throw new Error('Ticket reference missing from backend response.');
        }

        setActiveAssistantAvatar('logo');
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            sender: 'assistant',
            text:
              `Your support request has been submitted successfully! Our team will review your request.\n\n` +
              `Ticket Reference Number: ${record.ticketReference}`,
            avatarKey: 'logo',
          },
        ]);
        setActiveOptions([
          {
            id: 'return_help_center',
            label: 'Start over',
            action: 'return_help_center',
            variant: 'chip',
          },
          {
            id: 'end_support',
            label: 'End Support',
            action: 'end_support',
            variant: 'chip',
          },
        ]);
        setCursor({ ...c, screen: 'ticket_submitted' });
      } catch (err: any) {
        setIsTyping(false);
        const msg =
          err?.response?.data?.error?.message ||
          'We could not submit your support ticket right now. Please try again.';
        setMessages((prev) => [...prev, { id: nextId(), sender: 'assistant', text: String(msg) }]);
        setActiveOptions([
          {
            id: 'retry_submit',
            label: 'Retry Submit Ticket',
            action: 'confirm_submit_ticket',
            variant: 'purple',
          },
          {
            id: 'return_help_center',
            label: 'Start over',
            action: 'return_help_center',
            variant: 'chip',
          },
        ]);
      }
    },
    [userContext]
  );

  const handleOptionSelect = async (opt: ActiveOptionItem) => {
    if (opt.action === 'end_support') {
      if (navigation?.canGoBack?.()) {
        navigation.goBack();
      } else {
        void runNavigationStep({
          action: lockedUserType ? 'select_user_type' : 'init',
          userType: lockedUserType,
          nextCursor: {
            screen: lockedUserType ? 'category_selection' : 'user_type_selection',
            userType: lockedUserType,
          },
        });
      }
      return;
    }

    if (opt.action === 'dial_phone') {
      const telUri = opt.telUri || opt.tel_uri || (configuredPhone ? `tel:${configuredPhone}` : '');
      if (telUri) {
        Linking.openURL(telUri).catch(() => { });
      }
      return;
    }

    // Append user's selected option as a right-aligned dark slate chat bubble
    setMessages((prev) => [...prev, { id: nextId(), sender: 'user', text: opt.label }]);

    if (opt.action === 'init' || opt.action === 'return_help_center') {
      await runNavigationStep({
        action: lockedUserType ? 'select_user_type' : 'init',
        userType: lockedUserType,
        nextCursor: {
          screen: lockedUserType ? 'category_selection' : 'user_type_selection',
          userType: lockedUserType,
        },
      });
      return;
    }

    if (opt.action === 'select_user_type') {
      const uType = opt.id as SupportUserType;
      await runNavigationStep({
        action: 'select_user_type',
        userType: uType,
        nextCursor: { screen: 'category_selection', userType: uType },
      });
      return;
    }

    if (opt.action === 'back_to_categories') {
      const uType = cursor.userType || lockedUserType;
      await runNavigationStep({
        action: 'select_user_type',
        userType: uType,
        nextCursor: { screen: 'category_selection', userType: uType },
      });
      return;
    }

    if (opt.action === 'select_category') {
      const uType = cursor.userType || lockedUserType;
      await runNavigationStep({
        action: 'select_category',
        userType: uType,
        categoryId: opt.id,
        nextCursor: {
          screen: 'question_selection',
          userType: uType,
          categoryId: opt.id,
          categoryLabel: opt.label,
        },
      });
      return;
    }

    if (opt.action === 'back_to_questions') {
      const uType = cursor.userType || lockedUserType;
      await runNavigationStep({
        action: 'select_category',
        userType: uType,
        categoryId: cursor.categoryId,
        nextCursor: {
          screen: 'question_selection',
          userType: uType,
          categoryId: cursor.categoryId,
          categoryLabel: cursor.categoryLabel,
        },
      });
      return;
    }

    if (opt.action === 'select_question') {
      const uType = cursor.userType || lockedUserType;
      const qId = cursor.screen === 'question_selection' ? opt.id : cursor.questionId;
      await runNavigationStep({
        action: 'select_question',
        userType: uType,
        categoryId: cursor.categoryId,
        questionId: qId,
        nextCursor: {
          screen: 'solution',
          userType: uType,
          categoryId: cursor.categoryId,
          categoryLabel: cursor.categoryLabel,
          questionId: qId,
        },
      });
      return;
    }

    if (opt.action === 'resolve_issue') {
      const uType = cursor.userType || lockedUserType;
      await runNavigationStep({
        action: 'resolve_issue',
        userType: uType,
        categoryId: cursor.categoryId,
        questionId: cursor.questionId,
        nextCursor: { ...cursor, userType: uType, screen: 'resolved' },
      });
      return;
    }

    if (opt.action === 'escalate_issue') {
      const uType = cursor.userType || lockedUserType;
      await runNavigationStep({
        action: 'escalate_issue',
        userType: uType,
        categoryId: cursor.categoryId,
        questionId: cursor.questionId,
        nextCursor: {
          screen: 'contact_support',
          userType: uType,
          categoryId: cursor.categoryId,
          categoryLabel: cursor.categoryLabel,
          questionId: cursor.questionId,
          questionLabel: cursor.questionLabel,
          applicableFields: cursor.applicableFields,
          subOptions: cursor.subOptions,
        },
      });
      return;
    }

    if (opt.action === 'call_support') {
      const uType = cursor.userType || lockedUserType;
      await runNavigationStep({
        action: 'call_support',
        userType: uType,
        categoryId: cursor.categoryId,
        questionId: cursor.questionId,
        nextCursor: { ...cursor, userType: uType, screen: 'call_support' },
      });
      return;
    }

    if (opt.action === 'create_ticket') {
      const uType = cursor.userType || lockedUserType;
      setActiveOptions([]);
      setIsTyping(true);
      let loadedCtx: SupportUserContext | null = userContext;
      let ticketMeta: SupportScreenPayload | null = null;

      try {
        const [ctxRes, navRes] = await Promise.all([
          supportApi.getContext(uType).catch(() => null),
          supportApi
            .navigate({
              action: 'create_ticket',
              userType: uType,
              categoryId: cursor.categoryId,
              questionId: cursor.questionId,
            })
            .catch(() => null),
        ]);
        if (ctxRes?.data?.data) {
          loadedCtx = ctxRes.data.data;
          setUserContext(loadedCtx);
        }
        ticketMeta = navRes?.data?.data || null;
      } catch {
        // Fallback to cursor metadata
      }

      setIsTyping(false);

      const cleanCursor: FlowCursor = {
        ...cursor,
        userType: uType,
        applicableFields:
          ticketMeta?.applicableFields || ticketMeta?.applicable_fields || cursor.applicableFields,
        subOptions: ticketMeta?.subOptions || ticketMeta?.sub_options || cursor.subOptions,
        selectedPropertyId: undefined,
        selectedBookingId: undefined,
        selectedTransactionRef: undefined,
        selectedSubOptionId: undefined,
        selectedSubOptionLabel: undefined,
      };
      await startTicketStep(cleanCursor, loadedCtx);
      return;
    }

    if (opt.action === 'ticket_pick_property') {
      await startTicketStep(
        { ...cursor, selectedPropertyId: opt.id === '__skip__' ? '' : opt.id },
        userContext
      );
      return;
    }

    if (opt.action === 'ticket_pick_booking') {
      await startTicketStep(
        { ...cursor, selectedBookingId: opt.id === '__skip__' ? '' : opt.id },
        userContext
      );
      return;
    }

    if (opt.action === 'ticket_pick_transaction') {
      await startTicketStep(
        { ...cursor, selectedTransactionRef: opt.id === '__skip__' ? '' : opt.id },
        userContext
      );
      return;
    }

    if (opt.action === 'ticket_pick_reason') {
      await startTicketStep(
        { ...cursor, selectedSubOptionId: opt.id, selectedSubOptionLabel: opt.label },
        userContext
      );
      return;
    }

    if (opt.action === 'confirm_submit_ticket') {
      await submitTicketToBackend(cursor);
    }
  };

  const handleClose = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    }
  };

  const handleShowMyTickets = async () => {
    setActiveOptions([]);
    setIsTyping(true);
    try {
      const res = await supportApi.getMyTickets();
      const tickets = Array.isArray(res?.data?.data) ? res.data.data : [];
      setIsTyping(false);

      if (tickets.length === 0) {
        setMessages((prev) => [
          ...prev,
          { id: nextId(), sender: 'assistant', text: 'You have not submitted any support tickets yet.' },
        ]);
      } else {
        const summary = tickets
          .slice(0, 5)
          .map(
            (t) =>
              `• ${t.ticketReference} (${t.status})\n  ${t.issueLabel} — ${t.categoryLabel}`
          )
          .join('\n\n');
        setMessages((prev) => [
          ...prev,
          { id: nextId(), sender: 'assistant', text: `Your recent support tickets:\n\n${summary}` },
        ]);
      }
    } catch {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          sender: 'assistant',
          text: 'Sign in to view your submitted support tickets, or choose an option below.',
        },
      ]);
    }

    setActiveOptions([
      {
        id: 'return_help_center',
        label: 'Start over',
        action: 'return_help_center',
        variant: 'chip',
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Minimal Header matching template */}
      <View style={[styles.header, { paddingTop: topPad + 4 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerSideSlot}>
            <TouchableOpacity
              style={styles.headerTicketsBtn}
              onPress={handleShowMyTickets}
              activeOpacity={0.75}
              accessibilityLabel="My Support Tickets"
            >
              <Ionicons name="receipt-outline" size={17} color="#374151" />
            </TouchableOpacity>
          </View>

          <Text style={styles.headerTitle} numberOfLines={1}>
            Rennto Support
          </Text>

          <TouchableOpacity
            style={styles.headerCloseBtn}
            onPress={handleClose}
            activeOpacity={0.75}
            accessibilityLabel="Close Support"
          >
            <Ionicons name="close" size={24} color="#111827" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Scrollable Chat Area */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatScroll}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Team Cluster: [Avatar1, Avatar2] + Transparent Rennto Logo Center + [Avatar3, Avatar4] */}
        <View style={styles.heroSection}>
          <View style={styles.avatarCluster}>
            <View style={[styles.teamAvatarOuter, styles.teamAvatarLeft1]}>
              <SupportAvatarOne size={44} />
            </View>
            <View style={[styles.teamAvatarOuter, styles.teamAvatarLeft2]}>
              <SupportAvatarTwo size={44} />
            </View>
            <View style={styles.centerLogoWrap}>
              <Image
                source={ASSET_REGISTRY.rennto_icon}
                style={styles.centerLogoImage}
                resizeMode="contain"
              />
            </View>
            <View style={[styles.teamAvatarOuter, styles.teamAvatarRight1]}>
              <SupportAvatarThree size={44} />
            </View>
            <View style={[styles.teamAvatarOuter, styles.teamAvatarRight2]}>
              <SupportAvatarFour size={44} />
            </View>
          </View>
          <Text style={styles.heroTitle}>Rennto Support Team</Text>
          <Text style={styles.heroSubtitle}>Ask for the team if needed</Text>
        </View>

        {/* Centered Date Pill */}
        <View style={styles.datePillWrap}>
          <View style={styles.datePill}>
            <Text style={styles.datePillText}>{dateLabel}</Text>
          </View>
        </View>

        {/* Conversation Thread */}
        <View style={styles.messagesList}>
          {messages.map((msg) => {
            if (msg.sender === 'user') {
              const userInitial = (userDisplayName || userContext?.contactName || '')
                .trim()
                .charAt(0)
                .toUpperCase();
              return (
                <View key={msg.id} style={styles.userRow}>
                  <View style={styles.userBubble}>
                    <Text style={styles.userText}>{msg.text}</Text>
                  </View>
                  <View style={styles.userAvatarCircle}>
                    {userProfileImage ? (
                      <Image
                        source={{ uri: userProfileImage }}
                        style={styles.userAvatarImage}
                        resizeMode="cover"
                      />
                    ) : userInitial ? (
                      <Text style={styles.userAvatarInitial}>{userInitial}</Text>
                    ) : (
                      <Ionicons name="person" size={14} color="#7C3AED" />
                    )}
                  </View>
                </View>
              );
            }

            if (msg.sender === 'emergency') {
              return (
                <View key={msg.id} style={styles.assistantRow}>
                  <AssistantAvatarBadge avatarKey={msg.avatarKey} />
                  <View style={styles.emergencyBubble}>
                    <Text style={styles.emergencyText}>{msg.text}</Text>
                  </View>
                </View>
              );
            }

            return (
              <View key={msg.id} style={styles.assistantRow}>
                <AssistantAvatarBadge avatarKey={msg.avatarKey} />
                <View style={styles.assistantBubble}>
                  <Text style={styles.assistantText}>{msg.text}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {isTyping && <TypingIndicatorBubble avatarKey={activeAssistantAvatar} />}
      </ScrollView>

      {/* Bottom-Docked Compact Left-to-Right Quick Reply Options */}
      {!isTyping && activeOptions.length > 0 && (
        <View style={[styles.bottomOptionsDock, { paddingBottom: bottomPad }]}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.optionsScrollContent}
          >
            {activeOptions.map((opt) => {
              const isPurple = opt.variant === 'purple';
              const isGreen = opt.variant === 'green';
              const iconName = opt.icon ? OPTION_ICON_MAP[opt.icon] : undefined;
              const iconColor = isPurple || isGreen ? '#FFFFFF' : '#374151';
              const displayLabel =
                opt.action === 'return_help_center' && opt.label === 'Return to Help Center'
                  ? 'Start over'
                  : opt.label;

              return (
                <TouchableOpacity
                  key={`${opt.action}_${opt.id}`}
                  style={[
                    styles.optionChip,
                    isPurple && styles.optionChipPrimaryPurple,
                    isGreen && styles.optionChipPrimaryGreen,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => handleOptionSelect(opt)}
                >
                  {iconName && <Ionicons name={iconName} size={13} color={iconColor} />}
                  <Text
                    style={[
                      styles.optionChipText,
                      (isPurple || isGreen) && styles.optionChipTextWhite,
                    ]}
                  >
                    {displayLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

export default SupportCenterScreen;
