import { StyleSheet } from 'react-native';

export const RENNTO_LOGO_PURPLE = '#7C3AED';
export const ASSISTANT_BUBBLE_BG = '#F1F3F5';
export const OPTION_CHIP_BG = '#EFF2F6';
export const RENNTO_GREEN = '#059669';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  headerSideSlot: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTicketsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  headerCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Scrollable Thread */
  chatScroll: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  chatContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },

  /* Hero Team Cluster: [Avatar1, Avatar2] + Transparent Rennto Logo Center + [Avatar3, Avatar4] */
  heroSection: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 14,
  },
  avatarCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 66,
    marginBottom: 12,
  },
  teamAvatarOuter: {
    width: 46,
    height: 46,
    borderRadius: 23,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  teamAvatarLeft1: {
    zIndex: 1,
    marginRight: -11,
  },
  teamAvatarLeft2: {
    zIndex: 2,
    marginRight: -8,
  },
  centerLogoWrap: {
    width: 58,
    height: 58,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  centerLogoImage: {
    width: 54,
    height: 54,
  },
  teamAvatarRight1: {
    zIndex: 2,
    marginLeft: -8,
  },
  teamAvatarRight2: {
    zIndex: 1,
    marginLeft: -11,
  },
  heroTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
  },

  /* Date Pill */
  datePillWrap: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  datePill: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  datePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },

  /* Messages */
  messagesList: {
    gap: 12,
  },
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    gap: 8,
    paddingRight: 32,
  },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  msgAvatarLogo: {
    width: 24,
    height: 24,
  },
  userAvatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#EDE9FE',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  userAvatarImage: {
    width: 28,
    height: 28,
  },
  userAvatarInitial: {
    fontSize: 12,
    fontWeight: '700',
    color: RENNTO_LOGO_PURPLE,
  },
  assistantBubble: {
    backgroundColor: ASSISTANT_BUBBLE_BG,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexShrink: 1,
  },
  assistantText: {
    fontSize: 14.5,
    lineHeight: 20.5,
    color: '#1F2937',
    fontWeight: '500',
  },
  emergencyBubble: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    flexShrink: 1,
  },
  emergencyText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#991B1B',
    fontWeight: '600',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    gap: 8,
    paddingLeft: 32,
  },
  userBubble: {
    backgroundColor: RENNTO_LOGO_PURPLE,
    borderRadius: 11,
    paddingHorizontal: 15,
    paddingVertical: 10,
    flexShrink: 1,
    maxWidth: '84%',
  },
  userText: {
    fontSize: 14.5,
    lineHeight: 20,
    color: '#FFFFFF',
    fontWeight: '600',
  },

  /* Typing Indicator */
  typingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  typingBubble: {
    backgroundColor: ASSISTANT_BUBBLE_BG,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6B7280',
  },

  /* Bottom-Docked Quick-Reply Option Area (unchanged template option style) */
  bottomOptionsDock: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingTop: 10,
    maxHeight: '42%',
  },
  optionsScrollContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 4,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  optionChip: {
    backgroundColor: OPTION_CHIP_BG,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  optionChipPrimaryPurple: {
    backgroundColor: RENNTO_LOGO_PURPLE,
  },
  optionChipPrimaryGreen: {
    backgroundColor: RENNTO_GREEN,
  },
  optionChipText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    color: '#1F2937',
  },
  optionChipTextWhite: {
    color: '#FFFFFF',
  },
});

export default styles;
