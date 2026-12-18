# Rennto Mobile — Frontend Styling & CSS Separation Guide

> **Official Styling System & Architecture Guide**  
> Comprehensive documentation on color tokens, stylesheet separation conventions, layout standards, micro-animations, and elevation patterns in `rennto-mobile`.

---

## 1. Core Principles of the Styling Architecture

1. **Strict Separation of Concerns:**  
   UI component files (`.tsx`) must contain only presentation structure, state orchestration, and render logic. All `StyleSheet.create` definitions must live in an isolated, dedicated `.styles.ts` file alongside the component.
2. **Zero Inline Styles in Production:**  
   Hardcoded inline styles like `style={{ marginTop: 20, backgroundColor: 'purple' }}` are prohibited. All styles must reference semantic style keys from the dedicated stylesheet. Dynamic style values (such as animated coordinates or calculated heights) are composed using array syntax: `style={[styles.container, dynamicStyle]}`.
3. **Harmonious Token Usage:**  
   Colors, fonts, and borders must strictly use the tokens defined in `src/theme/colors.ts`. Never use raw arbitrary hex codes in stylesheets unless defining a gradient stop or a specialized status color.

---

## 2. Design Tokens & Color Palette

All design tokens are centralized in `src/theme/colors.ts`:

```typescript
const THEME = {
  PRIMARY: '#4A00E0',        // Vibrant Deep Purple (Brand Primary)
  SECONDARY: '#8E2DE2',      // Electric Violet (Gradient & Accents)
  TEXT_PRIMARY: '#1E1B4B',   // Deep Indigo Slate (High-contrast headings & titles)
  TEXT_SECONDARY: '#6B7280', // Neutral Slate (Subtitles, labels & descriptions)
  TEXT_LIGHT: '#9CA3AF',     // Light Gray (Placeholders & inactive icons)
  BACKGROUND: '#FFFFFF',     // Clean White (Page canvas)
  WHITE: '#FFFFFF',          // Pure White (Card containers & modal surfaces)
  SUCCESS: '#10B981',        // Emerald Green (Confirmations & paid badges)
};
```

### Specialized Status & Action Colors

| Purpose | Hex Code | Usage |
|:---|:---|:---|
| **Income / Inflow** | `#2563EB` | Income summary card, rent collection metrics |
| **Expense / Outflow** | `#DC2626` | Expense summary card, decline buttons, overdue alerts |
| **Pending / In Review** | `#D97706` | Pending approval badges, scheduled visit tags |
| **Active / Online** | `#10B981` | Active property indicators, UPI verification badges |
| **Card Borders** | `#E5E7EB` | Hairline borders for elevation and structure |
| **Card Background** | `#F9FAFB` | Subtle gray fill for nested sections and inputs |

---

## 3. Stylesheet File Separation Convention

Every component or screen must have a 1:1 matching stylesheet:

```
src/app/owner-mobile/screens/account/
├── OwnerAccountScreen.tsx                      # Component logic & JSX only
├── OwnerAccountScreen.styles.ts                # Dedicated StyleSheet
├── OwnerAdvanceBookingRequestsScreen.tsx       # Component logic & JSX only
├── OwnerAdvanceBookingRequestsScreen.styles.ts # Dedicated StyleSheet
├── OwnerVacateRequestsScreen.tsx               # Component logic & JSX only
├── OwnerVacateRequestsScreen.styles.ts         # Dedicated StyleSheet
├── OwnerExpenseScreen.tsx                      # Component logic & JSX only
├── OwnerExpenseScreen.styles.ts                # Dedicated StyleSheet
├── OwnerPaymentHistoryScreen.tsx               # Component logic & JSX only
├── OwnerPaymentHistoryScreen.styles.ts         # Dedicated StyleSheet
├── OwnerEditProfileScreen.tsx                  # Component logic & JSX only
└── OwnerEditProfileScreen.styles.ts            # Dedicated StyleSheet
```

### Recommended Boilerplate for `.styles.ts`

```typescript
import { StyleSheet, Platform } from 'react-native';
import THEME from '../../../../theme/colors';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.BACKGROUND,
  },
  card: {
    backgroundColor: THEME.WHITE,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: THEME.TEXT_PRIMARY,
  },
  subtitle: {
    fontSize: 14,
    color: THEME.TEXT_SECONDARY,
    marginTop: 4,
  },
});

export default styles;
```

---

## 4. UI Patterns & Micro-Animations

### 4.1 Financial Coin Parabolic Jump Animation
Used in `OwnerFinancialSummarySection.tsx` and orchestrated by `OwnerAccountScreen.tsx`:

- **Path of Motion:** 4 staggered gold coins jump in a natural parabolic arc:
  - Phase 1: Jumps from **Income Card** (`#2563EB`) -> **Expenses Card** (`#DC2626`).
  - Phase 2: Jumps from **Expenses Card** -> **Net Profit Card** (`#10B981`).
- **Arrival Feedback:** Upon the 4th coin arriving in the Net Profit container:
  - `profitPulseAnim`: Scaled momentarily from `1.0` to `1.06` and springs back with `friction: 4`.
  - `profitGlowOpacity`: Pulses from `0` to `0.85` and fades smoothly, creating a glowing emerald halo.

### 4.2 Draggable AI FAB (Floating Action Button)
Implemented in `OwnerAiAssistantModal.tsx`:
- Wrapped with `Animated.View` and managed by React Native's `PanResponder`.
- Free-form dragging anywhere across the screen boundaries.
- Spring-back velocity physics preventing the FAB from being lost off-screen.
- 56x56 circular container with `#4A00E0` primary gradient and double shadow elevation.

---

## 5. Responsive Cross-Platform Elevation & Shadows

To ensure consistent visual depth across both iOS (which uses Quartz Core shadows) and Android (which uses Material elevation):

```typescript
export const SHADOWS = {
  sm: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
    },
    android: {
      elevation: 2,
    },
  }),
  md: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
    android: {
      elevation: 4,
    },
  }),
  lg: Platform.select({
    ios: {
      shadowColor: '#4A00E0',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
    },
    android: {
      elevation: 8,
    },
  }),
};
```

---

## 6. Stylesheet Index & Directory Mapping

| Screen / Component | Dedicated Stylesheet File | Key Style Objects |
|:---|:---|:---|
| **Owner Dashboard** | `BuildingScreen.styles.ts` & `BuildingFloor.styles.ts` | Container, Grid, Floor Sidebar, Bed Dots |
| **Owner Payments** | `OwnerPaymentsScreen.styles.ts` | Summary Cards, Overdue Banner, Payment Cards, Dialogs |
| **Owner Account** | `OwnerAccountScreen.styles.ts` | Base Container, Draggable AI FAB, Chat Modal, Cards |
| **Advance Bookings** | `OwnerAdvanceBookingRequestsScreen.styles.ts` | Tab Filters, Search Bar, Tenant Card, Action Buttons |
| **Vacate Requests** | `OwnerVacateRequestsScreen.styles.ts` | Room Details Grid, Tenant Remarks Box, Approve/Decline Modals |
| **Expense Manager** | `OwnerExpenseScreen.styles.ts` | Form Inputs, Date Picker Button, Currency Formatter, CTA |
| **Payment History** | `OwnerPaymentHistoryScreen.styles.ts` | Monthly Filter Pill, PDF Export Icon, Image Lightbox |
| **Edit Profile** | `OwnerEditProfileScreen.styles.ts` | Avatar Preview, Camera Edit Badge, Input Fields, Save Button |
