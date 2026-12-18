import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export type SupportAgentAvatarKey = 'agent_1' | 'agent_2' | 'agent_3' | 'agent_4';

/** Left 1: Short brown hair character on soft sky-blue backdrop */
export function SupportAvatarOne({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <SvgGradient id="a1bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#BAE6FD" />
          <Stop offset="1" stopColor="#93C5FD" />
        </SvgGradient>
        <RadialGradient id="a1skin" cx="45%" cy="38%" r="60%">
          <Stop offset="0" stopColor="#F5C6A5" />
          <Stop offset="1" stopColor="#DDA07D" />
        </RadialGradient>
      </Defs>
      <Circle cx="32" cy="32" r="32" fill="url(#a1bg)" />
      {/* Shirt */}
      <Path d="M13 64 C14 51, 22 47, 32 47 C42 47, 50 51, 51 64 Z" fill="#6B5E5B" />
      <Rect x="27.5" y="40" width="9" height="9" rx="4" fill="#D59572" />
      {/* Ears */}
      <Circle cx="20.5" cy="30" r="2.6" fill="#DDA07D" />
      <Circle cx="43.5" cy="30" r="2.6" fill="#DDA07D" />
      {/* Face */}
      <Rect x="21" y="18" width="22" height="24" rx="11" fill="url(#a1skin)" />
      {/* Rosy cheeks */}
      <Ellipse cx="25.5" cy="32.5" rx="2.5" ry="1.4" fill="#E8927C" opacity={0.45} />
      <Ellipse cx="38.5" cy="32.5" rx="2.5" ry="1.4" fill="#E8927C" opacity={0.45} />
      {/* Hair */}
      <Path
        d="M20 27 C19.5 16, 25.5 12, 32 12 C39 12, 44.5 16, 44 27 C41 24.5, 37 23.5, 32 23.5 C27 23.5, 23 24.5, 20 27 Z"
        fill="#7A5660"
      />
      {/* Eyes & Smile */}
      <Ellipse cx="27.5" cy="29.5" rx="1.4" ry="1.9" fill="#1F2937" />
      <Ellipse cx="36.5" cy="29.5" rx="1.4" ry="1.9" fill="#1F2937" />
      <Path
        d="M28.5 35.5 Q32 38 35.5 35.5"
        stroke="#7C2D12"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** Left 2: Curly-haired specialist on warm peach backdrop */
export function SupportAvatarTwo({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <SvgGradient id="a2bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FDE6C4" />
          <Stop offset="1" stopColor="#F8CFA1" />
        </SvgGradient>
        <RadialGradient id="a2skin" cx="45%" cy="38%" r="60%">
          <Stop offset="0" stopColor="#9C6447" />
          <Stop offset="1" stopColor="#72442D" />
        </RadialGradient>
      </Defs>
      <Circle cx="32" cy="32" r="32" fill="url(#a2bg)" />
      {/* Curly Locs Back */}
      <Circle cx="20" cy="24" r="6" fill="#292524" />
      <Circle cx="44" cy="24" r="6" fill="#292524" />
      <Circle cx="18" cy="33" r="5.5" fill="#292524" />
      <Circle cx="46" cy="33" r="5.5" fill="#292524" />
      <Circle cx="19" cy="41" r="4.8" fill="#1C1917" />
      <Circle cx="45" cy="41" r="4.8" fill="#1C1917" />
      {/* Top */}
      <Path d="M14 64 C15 51, 22 47, 32 47 C42 47, 49 51, 50 64 Z" fill="#F2B5A7" />
      <Rect x="28" y="40" width="8" height="9" rx="4" fill="#72442D" />
      {/* Face */}
      <Rect x="21.5" y="18.5" width="21" height="23.5" rx="10.5" fill="url(#a2skin)" />
      {/* Top Hair */}
      <Circle cx="26" cy="17.5" r="5" fill="#292524" />
      <Circle cx="32" cy="16" r="5.5" fill="#292524" />
      <Circle cx="38" cy="17.5" r="5" fill="#292524" />
      {/* Eyes & Smile */}
      <Ellipse cx="27.5" cy="29.5" rx="1.4" ry="1.8" fill="#111827" />
      <Ellipse cx="36.5" cy="29.5" rx="1.4" ry="1.8" fill="#111827" />
      <Path
        d="M28.5 35 Q32 37.8 35.5 35"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** Right 1: Turban & bearded specialist on warm apricot backdrop */
export function SupportAvatarThree({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <SvgGradient id="a3bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FDE2B8" />
          <Stop offset="1" stopColor="#F5C98E" />
        </SvgGradient>
        <RadialGradient id="a3skin" cx="45%" cy="40%" r="60%">
          <Stop offset="0" stopColor="#D69570" />
          <Stop offset="1" stopColor="#B37451" />
        </RadialGradient>
      </Defs>
      <Circle cx="32" cy="32" r="32" fill="url(#a3bg)" />
      {/* Shirt */}
      <Path d="M13 64 C14 51, 22 47, 32 47 C42 47, 50 51, 51 64 Z" fill="#F5C451" />
      <Rect x="28" y="40" width="8" height="9" rx="4" fill="#B37451" />
      {/* Face */}
      <Rect x="22" y="19" width="20" height="22" rx="10" fill="url(#a3skin)" />
      {/* Beard */}
      <Path
        d="M21.5 31 C21.5 40, 26 44, 32 44 C38 44, 42.5 40, 42.5 31 C40 33.5, 36.5 34.5, 32 34.5 C27.5 34.5, 24 33.5, 21.5 31 Z"
        fill="#2E1A18"
      />
      {/* Turban */}
      <Path
        d="M19 25 C19 14, 25 10.5, 32 10.5 C39 10.5, 45 14, 45 25 C40 22, 36 21, 32 21 C28 21, 24 22, 19 25 Z"
        fill="#F4CA64"
      />
      <Path d="M21 18.5 Q32 15 43 18.5" stroke="#D9A83E" strokeWidth="1.5" fill="none" />
      {/* Eyes & Smile */}
      <Ellipse cx="27.5" cy="28.5" rx="1.35" ry="1.7" fill="#111827" />
      <Ellipse cx="36.5" cy="28.5" rx="1.35" ry="1.7" fill="#111827" />
      <Path
        d="M28.8 36.2 Q32 38.4 35.2 36.2"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** Right 2: Golden-haired specialist on warm sand-gold backdrop */
export function SupportAvatarFour({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <SvgGradient id="a4bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F5D59B" />
          <Stop offset="1" stopColor="#E4B86D" />
        </SvgGradient>
        <RadialGradient id="a4skin" cx="45%" cy="38%" r="60%">
          <Stop offset="0" stopColor="#FCDAC4" />
          <Stop offset="1" stopColor="#EDB495" />
        </RadialGradient>
      </Defs>
      <Circle cx="32" cy="32" r="32" fill="url(#a4bg)" />
      {/* Hair Back */}
      <Path d="M19 25 C19 15, 25 12, 32 12 C39 12, 45 15, 45 25 L45 45 L19 45 Z" fill="#E8B95B" />
      {/* Top */}
      <Path d="M13 64 C14 51, 22 47, 32 47 C42 47, 50 51, 51 64 Z" fill="#374151" />
      <Rect x="28" y="40" width="8" height="9" rx="4" fill="#EDB495" />
      {/* Face */}
      <Rect x="22" y="19" width="20" height="22" rx="10" fill="url(#a4skin)" />
      {/* Bangs */}
      <Path
        d="M21.5 24 C22 16, 27 14, 32 14 C37 14, 42 16, 42.5 24 C38 20.5, 34 19.5, 31 20 C27.5 20.5, 24 21.5, 21.5 24 Z"
        fill="#F2C86B"
      />
      {/* Cheeks */}
      <Ellipse cx="26" cy="32.5" rx="2.3" ry="1.3" fill="#F48E82" opacity={0.45} />
      <Ellipse cx="38" cy="32.5" rx="2.3" ry="1.3" fill="#F48E82" opacity={0.45} />
      {/* Eyes & Smile */}
      <Ellipse cx="27.5" cy="29.5" rx="1.35" ry="1.8" fill="#1F2937" />
      <Ellipse cx="36.5" cy="29.5" rx="1.35" ry="1.8" fill="#1F2937" />
      <Path
        d="M29 35 Q32 37.5 35 35"
        stroke="#B45309"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

export function SupportAgentAvatarByKey({
  avatarKey,
  size = 28,
}: {
  avatarKey: SupportAgentAvatarKey;
  size?: number;
}) {
  switch (avatarKey) {
    case 'agent_1':
      return <SupportAvatarOne size={size} />;
    case 'agent_2':
      return <SupportAvatarTwo size={size} />;
    case 'agent_3':
      return <SupportAvatarThree size={size} />;
    case 'agent_4':
      return <SupportAvatarFour size={size} />;
    default:
      return <SupportAvatarOne size={size} />;
  }
}

export const CATEGORY_TO_AGENT_AVATAR: Record<string, SupportAgentAvatarKey> = {
  finding_property: 'agent_1',
  booking_visits: 'agent_2',
  rent_payments: 'agent_3',
  account_verification: 'agent_4',
  complaints_safety: 'agent_2',
  property_listing: 'agent_1',
  property_verification: 'agent_3',
  tenant_management: 'agent_2',
  payments_earnings: 'agent_4',
  account_support: 'agent_1',
};

export const SupportPersonLeftAvatar = SupportAvatarOne;
export const SupportPersonRightAvatar = SupportAvatarTwo;
