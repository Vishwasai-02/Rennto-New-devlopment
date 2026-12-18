# Rennto Mobile — Frontend Folder Structure, Architecture & Navigation Guide

> **Comprehensive Technical Master Reference**  
> Covers the full directory hierarchy, detailed file purposes, absolute and relative paths, navigation routing, screen parameter contracts, state management, and CSS separation across the `rennto-mobile` React Native / Expo application.

---

## 1. Visual Folder Structure Tree

```
rennto-mobile/
├── App.tsx                                                        # Application Root Entry Point & Stack Navigator
├── index.js                                                       # Expo Native Registration Entry
├── app.json                                                       # Expo Application & Native Module Configuration
├── package.json                                                   # Dependencies, Scripts & SDK Definition
├── tsconfig.json                                                  # TypeScript Compiler Configuration
│
├── docs/                                                          # Engineering Architecture & System Documentation
│   ├── FRONTEND_FOLDER_STRUCTURE.md                               # [This File] Complete Folder & File Master Guide
│   ├── FRONTEND_STYLING_GUIDE.md                                  # CSS Separation, Design Tokens & Styling Guide
│   ├── OWNER_ACCOUNT_ARCHITECTURE_AND_NAVIGATION_GUIDE.md        # Owner Account Domain Architectural Reference
│   └── RENNTO_CORE_MODULES_API_AND_FILE_PATHS.md                 # Core REST APIs & Modules Reference
│
├── src/
│   ├── app/                                                       # Role-Based Feature Modules
│   │   ├── owner-mobile/                                          # Property Owner Mobile Domain
│   │   │   ├── screens/
│   │   │   │   ├── account/                                       # Owner Profile, Portfolio & Account Management
│   │   │   │   │   ├── index.ts                                   # Barrel Export for Account Screens & Styles
│   │   │   │   │   ├── OwnerAccountScreen.tsx                     # Main Dashboard Controller (696 Lines)
│   │   │   │   │   ├── OwnerAccountScreen.styles.ts               # Primary Account Screen StyleSheet
│   │   │   │   │   │
│   │   │   │   │   ├── components/                                # Deconstructed Modular UI Sections
│   │   │   │   │   │   ├── OwnerAccountHeader.tsx                 # Gradient Header, Avatar, Role Badge
│   │   │   │   │   │   ├── OwnerFinancialSummarySection.tsx       # Income/Expense Cards, Coin Jump Animations
│   │   │   │   │   │   ├── OwnerQuickActionsSection.tsx           # Quick Actions Grid (Building, Tenants, etc.)
│   │   │   │   │   │   ├── OwnerManageAccountsSection.tsx         # Active Property Card & Portfolio Switcher
│   │   │   │   │   │   ├── OwnerAccountSettingsSection.tsx        # Settings Navigation List
│   │   │   │   │   │   ├── OwnerAccountModals.tsx                 # Switcher, Add Property & Images Modals
│   │   │   │   │   │   ├── OwnerProfileEditModal.tsx              # Avatar Picker & Profile Action Sheet
│   │   │   │   │   │   ├── OwnerAiAssistantModal.tsx              # Draggable AI Assistant FAB & Chat Modal
│   │   │   │   │   │   └── OwnerAccountSubcomponents.tsx          # Pure Atomic Primitives (FinanceCard, Row, etc.)
│   │   │   │   │   │
│   │   │   │   │   ├── OwnerAdvanceBookingRequestsScreen.tsx      # Advance Booking Approval Screen
│   │   │   │   │   ├── OwnerAdvanceBookingRequestsScreen.styles.ts# Advance Booking Stylesheet
│   │   │   │   │   │
│   │   │   │   │   ├── OwnerVacateRequestsScreen.tsx              # Tenant Vacate Request Management Screen
│   │   │   │   │   ├── OwnerVacateRequestsScreen.styles.ts        # Vacate Requests Stylesheet
│   │   │   │   │   │
│   │   │   │   │   ├── OwnerExpenseScreen.tsx                     # Add / Edit Expense Screen
│   │   │   │   │   ├── OwnerExpenseScreen.styles.ts               # Expense Screen Stylesheet
│   │   │   │   │   │
│   │   │   │   │   ├── OwnerPaymentHistoryScreen.tsx              # Rent Collections Ledger & PDF Report Screen
│   │   │   │   │   ├── OwnerPaymentHistoryScreen.styles.ts        # Payment History Stylesheet
│   │   │   │   │   │
│   │   │   │   │   ├── OwnerEditProfileScreen.tsx                 # Owner & Property Details Edit Screen
│   │   │   │   │   └── OwnerEditProfileScreen.styles.ts           # Edit Profile Stylesheet
│   │   │   │   │
│   │   │   │   ├── payments/                                      # Owner Rent Collections & Ledger Domain
│   │   │   │   │   ├── index.ts                                   # Barrel Export for Payments Screen
│   │   │   │   │   ├── OwnerPaymentsScreen.tsx                    # Primary Payments Screen Controller
│   │   │   │   │   ├── OwnerPaymentsScreen.styles.ts              # Payments Screen Modular StyleSheet
│   │   │   │   │   ├── OwnerPayments.constants.ts                 # Dummy Data, Status Filters & Helpers
│   │   │   │   │   └── components/                                # Deconstructed Modular Payment Sections
│   │   │   │   │       ├── OwnerPaymentsHeader.tsx                # Payment Screen Top Header & Badges
│   │   │   │   │       ├── OwnerPaymentsSummaryCards.tsx          # Summary Cards (Total, Collected, Pending)
│   │   │   │   │       ├── OwnerReminderSection.tsx               # Overdue Reminder Banner & Action
│   │   │   │   │       ├── OwnerTenantPaymentCard.tsx             # Tenant Rent Card with Action Buttons
│   │   │   │   │       ├── OwnerPaymentSetupModals.tsx            # Bank / UPI QR Setup Modal
│   │   │   │   │       ├── OwnerVerificationModals.tsx            # Payment Verification Slip Modal
│   │   │   │   │       ├── OwnerRemainingBalanceModals.tsx        # Partial Balance Adjustment Modal
│   │   │   │   │       └── OwnerReminderModals.tsx                # Custom WhatsApp/SMS Reminder Modal
│   │   │   │   │
│   │   │   │   ├── dashboard/                                     # Owner Main Property / Building Dashboard
│   │   │   │   │   ├── OwnerDashboardScreen.tsx                   # Building Grid, Floor Plan & Room Management
│   │   │   │   │   ├── css/                                       # Separated Dashboard Stylesheets
│   │   │   │   │   │   ├── BuildingScreen.styles.ts               # Container, Grid & Stats Styles
│   │   │   │   │   │   └── BuildingFloor.styles.ts                # Floor Sidebar & Room Layout Styles
│   │   │   │   │   ├── hooks/                                     # Dashboard State & Business Hooks
│   │   │   │   │   │   └── useBuildingManager.ts                  # Property Floor/Room CRUD State Engine
│   │   │   │   │   └── components/                                # Deconstructed Dashboard Widgets
│   │   │   │   │       ├── HeaderHero.tsx                         # Property Cover Photo & Hero Info
│   │   │   │   │       ├── StatsOverview.tsx                      # Total Beds, Rooms, Occupied/Vacant Stats
│   │   │   │   │       ├── ViewModeToggle.tsx                     # Grid vs List Toggle
│   │   │   │   │       ├── FloorSidebar.tsx                       # Vertical Floor Switcher Bar
│   │   │   │   │       ├── RoomGridCard.tsx                       # Room Card with Bed Allotment Dots
│   │   │   │   │       ├── ListViewSection.tsx                    # Linear List of All Tenants
│   │   │   │   │       ├── TenantRegistrationModal.tsx            # Quick Tenant Onboarding Modal
│   │   │   │   │       └── TenantsListModal.tsx                   # Tenant Allocation Inspection Modal
│   │   │   │   │
│   │   │   │   ├── issues/                                        # Owner Issues & Maintenance Tracking
│   │   │   │   │   └── OwnerIssuesScreen.tsx                      # Live Ticket Management & Resolution
│   │   │   │   └── tenants/                                       # Tenant Directory & KYC Records
│   │   │   │       └── TenantsScreen.tsx                          # Full Tenant Register & Active Leases
│   │   │   │
│   │   │   └── features/                                          # Owner-Specific Reusable Feature Blocks
│   │   │
│   │   └── tenant-mobile/                                         # Tenant Mobile Experience Domain
│   │       └── screens/                                           # Tenant Screen Hierarchy (Feed, Issues, etc.)
│   │
│   ├── navigation/                                                # Core Navigators & Routing Configuration
│   │   ├── navigation.types.ts                                    # RootStackParamList & Navigation Types
│   │   ├── OwnerTabNavigator.tsx                                  # Fixed 4-Tab Bottom Dock for Owners
│   │   └── TenantTabNavigator.tsx                                 # Fixed 4-Tab Bottom Dock for Tenants
│   │
│   ├── context/                                                   # Global React Context State Engines
│   │   ├── BookingContext.tsx                                     # Advance Booking & Vacate Alert Triggers
│   │   ├── OwnerAccountContext.tsx                                # Multi-Property Portfolio & Auth State
│   │   ├── IssuesContext.tsx                                      # Maintenance Ticket Badges & Live Counts
│   │   ├── MaintenanceContext.tsx                                 # Server Maintenance Read-Only Guard
│   │   ├── AuthContext.tsx                                        # Global Authentication Tokens & Session
│   │   └── index.ts                                               # Context Barrel Exports
│   │
│   ├── theme/                                                     # Visual Design System Tokens
│   │   └── colors.ts                                              # Master Palette (Primary, Secondary, Success, Text)
│   │
│   ├── components/                                                # Shared Across Applications Components
│   │   ├── LanguageSelector.tsx                                   # Multi-Language Selection Modal
│   │   ├── OfflineView.tsx                                        # Offline Network Disconnection Fallback
│   │   ├── PropertyImagesUpload.tsx                               # Multi-Image Property Upload Modal
│   │   ├── buttons/                                               # Reusable App Buttons
│   │   ├── cards/                                                 # Reusable App Cards
│   │   ├── forms/                                                 # Reusable Form Fields
│   │   ├── inputs/                                                # Custom Text Inputs
│   │   ├── loaders/                                               # Activity Indicators & Skeletons
│   │   └── modals/                                                # Generic Dialogs & Confirmations
│   │
│   ├── services/                                                  # API Clients & Storage Infrastructure
│   │   ├── api/                                                   # Axios/Fetch HTTP REST Clients
│   │   │   ├── apiClient.ts                                       # Base Axios Instance with Interceptors
│   │   │   ├── authApi.ts                                         # Auth & OTP Endpoints
│   │   │   ├── bookingApi.ts                                      # Booking & Reservation Endpoints
│   │   │   ├── paymentApi.ts                                      # Payment Gateway & Receipts Endpoints
│   │   │   └── propertyApi.ts                                     # Property Data & Building Endpoints
│   │   ├── auth/                                                  # Token Storage & Token Refresh
│   │   ├── location/                                              # Geolocation Services
│   │   ├── notifications/                                         # Push Notification Listeners
│   │   └── storage/                                               # AsyncStorage Key-Value Helpers
│   │
│   └── utils/                                                     # Pure Helper Functions & Utilities
│       ├── LanguageContext.tsx                                    # Localization & i18n Translation Engine
│       ├── formatters.ts                                          # Currency, Date & Number Formatters
│       └── imageCompressor.ts                                     # Image Optimization & Resizing
```

---

## 2. Comprehensive File Purpose & Path Registry

Below is the definitive catalog of all core files, their exact disk paths, responsibilities, state management, and linkages.

---

### 2.1 Root Application & Navigation Controllers

#### 1. `App.tsx`
- **Relative Path:** `App.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/App.tsx`
- **Purpose:** Top-level application entry point. Initializes global providers, sets status bar aesthetics, builds the primary `NavigationContainer`, and registers all stack screens in `RootStackParamList`.
- **Key Registrations:**
  - Wraps root with `<LanguageProvider>`, `<BookingProvider>`, `<IssuesProvider>`, and `<SafeAreaProvider>`.
  - Configures smooth transition animations (`slide_from_right`, duration `260ms`).
  - Registers sub-screens: `OwnerAdvanceBookingRequests`, `OwnerVacateRequests`, `OwnerExpenseHistory`, `AddExpense`, `OwnerExpense`, `OwnerPaymentHistory`, and `OwnerEditProfile`.

#### 2. `src/navigation/navigation.types.ts`
- **Relative Path:** `src/navigation/navigation.types.ts`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/navigation/navigation.types.ts`
- **Purpose:** Centralized TypeScript definitions for navigation. Specifies the `RootStackParamList` containing type parameters for every screen in the app.
- **Route Definitions:**
  ```typescript
  export type RootStackParamList = {
    Splash: undefined;
    Onboarding: { role?: 'tenant' | 'owner' } | undefined;
    RoleSelection: undefined;
    OwnerDashboard: { screen?: string } | undefined;
    OwnerHome: { screen?: string } | undefined;
    OwnerAdvanceBookingRequests: undefined;
    OwnerVacateRequests: undefined;
    OwnerExpenseHistory: undefined;
    OwnerExpense: { expense?: any; onRefresh?: () => void } | undefined;
    AddExpense: undefined;
    OwnerPaymentHistory: { phone?: string } | undefined;
    OwnerEditProfile: undefined;
    OwnerRegistrationScreen: { isAddingAccount?: boolean; initialStep?: number; phone?: string; name?: string } | undefined;
    // ... Additional routes
  };
  ```

#### 3. `src/navigation/OwnerTabNavigator.tsx`
- **Relative Path:** `src/navigation/OwnerTabNavigator.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/navigation/OwnerTabNavigator.tsx`
- **Purpose:** Fixed bottom tab navigation dock that stays anchored at the bottom of all owner screens.
- **Tabs Configured:**
  1. `Home` -> `OwnerDashboardScreen`
  2. `Issues` -> `OwnerIssuesScreen` (with dynamic pending badge count from `useIssues()`)
  3. `Payments` -> `OwnerPaymentsScreen`
  4. `Account` -> `OwnerAccountScreen`

---

### 2.2 Owner Account Domain (`src/app/owner-mobile/screens/account/`)

#### 1. `OwnerAccountScreen.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/OwnerAccountScreen.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/OwnerAccountScreen.tsx`
- **Line Count:** **696 Lines** (strictly conforms to the 500–700 line production budget).
- **Purpose:** Acts as the primary orchestrator and controller for the Owner Account domain.
- **Responsibilities:**
  - Manages owner profile data, photo uploading, and multi-property account synchronization via `OwnerAccountContext`.
  - Calculates financial figures (`totalIncome`, `totalExpenses`, `netProfit`).
  - Coordinates the dynamic parabolic coin jumping animation: 4 coins jump in a staggered loop from **Income** -> **Expenses** -> **Net Profit**, triggering a scale pulse and green glow upon arrival.
  - Controls draggable AI Assistant FAB with touch gesture tracking and support chat modal.
  - Orchestrates all modular sections (`OwnerAccountHeader`, `OwnerFinancialSummarySection`, `OwnerQuickActionsSection`, `OwnerManageAccountsSection`, `OwnerAccountSettingsSection`).

#### 2. `OwnerAccountScreen.styles.ts`
- **Relative Path:** `src/app/owner-mobile/screens/account/OwnerAccountScreen.styles.ts`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/OwnerAccountScreen.styles.ts`
- **Purpose:** Houses all styling definitions for `OwnerAccountScreen` and re-exports sub-screen styles for consolidated imports.

#### 3. `components/OwnerAccountHeader.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountHeader.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerAccountHeader.tsx`
- **Purpose:** Renders the vibrant purple gradient hero section, owner avatar with fallback initial, camera icon badge, owner name, and property type badge (`Hostel Owner`, `Apartment Owner`, `Commercial Owner`).

#### 4. `components/OwnerFinancialSummarySection.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerFinancialSummarySection.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerFinancialSummarySection.tsx`
- **Purpose:** Displays the financial dashboard overview:
  - Header with title and interactive sparkle button to replay coin jumps.
  - 2-column row of `FinanceCard` components for **Income** (`#2563EB`) and **Expenses** (`#DC2626`).
  - Full-width **Net Profit** card with trend indicator and pulsating glow container.
  - Absolute overlay layer rendering the 4 parabolic flying coin animated elements.

#### 5. `components/OwnerQuickActionsSection.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerQuickActionsSection.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerQuickActionsSection.tsx`
- **Purpose:** 2x2 grid providing direct one-tap shortcuts to:
  - **Edit Building:** Navigates to `Home` with `{ editMode: true }`.
  - **Tenants:** Navigates to `Tenants` screen.
  - **Add Expense:** Navigates to `AddExpense` screen.
  - **Upload Images:** Opens `OwnerPropertyImagesModal`.

#### 6. `components/OwnerManageAccountsSection.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerManageAccountsSection.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerManageAccountsSection.tsx`
- **Purpose:** Multi-property card showing the currently selected property (thumbnail, address, category), a switch account pill button showing count of registered properties, and an "Add Another Property" row.

#### 7. `components/OwnerAccountSettingsSection.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountSettingsSection.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerAccountSettingsSection.tsx`
- **Purpose:** Renders the clean vertical list of settings options:
  - Advance Booking Requests -> `OwnerAdvanceBookingRequests`
  - Vacate Requests -> `OwnerVacateRequests`
  - Expense History -> `OwnerExpenseHistory`
  - Payment History -> `OwnerPaymentHistory`
  - Languages -> Triggers `LanguageSelector` modal
  - Logout -> Shows confirmation dialog, clears tokens, and resets navigation to `RoleSelection`.

#### 8. `components/OwnerAccountModals.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountModals.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerAccountModals.tsx`
- **Purpose:** Houses modular dialogs:
  - `OwnerAccountSwitcherModal`: Bottom sheet modal listing all owner properties with status badges (`Approved`, `Pending`, `Suspended`) and switch selection triggers.
  - `OwnerPropertyImagesModal`: Modal housing `PropertyImagesUpload`.
  - `OwnerAddAccountModal`: Modal guiding registration of a new property in the portfolio.

#### 9. `components/OwnerProfileEditModal.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerProfileEditModal.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerProfileEditModal.tsx`
- **Purpose:** Bottom action sheet modal allowing owners to take a new photo with camera, pick an image from the device gallery, or navigate to full profile editing.

#### 10. `components/OwnerAiAssistantModal.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerAiAssistantModal.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerAiAssistantModal.tsx`
- **Purpose:** Floating animated FAB with pan gesture responders and interactive AI chat modal answering owner property management questions.

#### 11. `components/OwnerAccountSubcomponents.tsx`
- **Relative Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountSubcomponents.tsx`
- **Absolute Path:** `c:/Users/91888/Desktop/abhirenntoo/Rennto-platform/Rennto/Rennto-frontend/rennto-mobile/src/app/owner-mobile/screens/account/components/OwnerAccountSubcomponents.tsx`
- **Purpose:** Pure, reusable UI building blocks (`FinanceCard`, `QuickActionBtn`, `SettingsRow`) with strict prop types.

---

### 2.3 Separated Sub-Screens in Owner Account

#### 1. `OwnerAdvanceBookingRequestsScreen.tsx` & `.styles.ts`
- **Screen Path:** `src/app/owner-mobile/screens/account/OwnerAdvanceBookingRequestsScreen.tsx`
- **Styles Path:** `src/app/owner-mobile/screens/account/OwnerAdvanceBookingRequestsScreen.styles.ts`
- **Purpose:** Management dashboard for tenant advance booking and room reservation requests.
- **Features:** Status category tabs (`All`, `Pending`, `Accepted`, `Declined`), search bar, request detail cards, and approve/decline actions with optimistic state updates.
- **API Endpoints:**
  - `GET /api/hostel-change/all/{storedOwner}/?status=all`
  - `POST /api/hostel-change/approve/{requestId}/`
  - `POST /api/hostel-change/reject/{requestId}/`

#### 2. `OwnerVacateRequestsScreen.tsx` & `.styles.ts`
- **Screen Path:** `src/app/owner-mobile/screens/account/OwnerVacateRequestsScreen.tsx`
- **Styles Path:** `src/app/owner-mobile/screens/account/OwnerVacateRequestsScreen.styles.ts`
- **Purpose:** Interface to manage tenant vacate/move-out notices.
- **Features:** Shows tenant details, room, floor, bed number, move-out date, and tenant reason remarks. Contains approval modal (removes tenant from building) and decline modal.
- **API Endpoints:**
  - `GET /api/vacate/requests/?owner_phone={storedOwner}`
  - `POST /api/vacate/request/{requestId}/approve/`
  - `POST /api/vacate/request/{requestId}/decline/`

#### 3. `OwnerExpenseScreen.tsx` & `.styles.ts`
- **Screen Path:** `src/app/owner-mobile/screens/account/OwnerExpenseScreen.tsx`
- **Styles Path:** `src/app/owner-mobile/screens/account/OwnerExpenseScreen.styles.ts`
- **Purpose:** Record new property expenses or update existing expense entries.
- **Features:** Dual mode (`Add Expense` vs `Edit Expense`), native date picker integration, category selection, and read-only maintenance mode protection.
- **API Endpoints:**
  - `POST /api/add-expense/`
  - `PUT /api/update-expense/{expenseId}/`

#### 4. `OwnerPaymentHistoryScreen.tsx` & `.styles.ts`
- **Screen Path:** `src/app/owner-mobile/screens/account/OwnerPaymentHistoryScreen.tsx`
- **Styles Path:** `src/app/owner-mobile/screens/account/OwnerPaymentHistoryScreen.styles.ts`
- **Purpose:** Complete ledger of all received rent payments with search, date filters, screenshot viewer, and PDF report generation.
- **Features:** One-tap PDF compilation using `expo-print` and instant sharing via `expo-sharing`.
- **API Endpoints:**
  - `GET /api/owner-payments/{phoneToUse}/`

#### 5. `OwnerEditProfileScreen.tsx` & `.styles.ts`
- **Screen Path:** `src/app/owner-mobile/screens/account/OwnerEditProfileScreen.tsx`
- **Styles Path:** `src/app/owner-mobile/screens/account/OwnerEditProfileScreen.styles.ts`
- **Purpose:** Full-page form to edit owner full name, property name, area/location, and profile picture.
- **Features:** Native camera/gallery photo picker and keyboard avoiding scroll view.
- **API Endpoints:**
  - `GET /api/owner_data/{phone}/`
  - `PUT /api/owner_profile_update/{phone}/`

---

### 2.4 Owner Payments Domain (`src/app/owner-mobile/screens/payments/`)

#### 1. `OwnerPaymentsScreen.tsx` & `.styles.ts`
- **Screen Path:** `src/app/owner-mobile/screens/payments/OwnerPaymentsScreen.tsx`
- **Styles Path:** `src/app/owner-mobile/screens/payments/OwnerPaymentsScreen.styles.ts`
- **Constants Path:** `src/app/owner-mobile/screens/payments/OwnerPayments.constants.ts`
- **Purpose:** Main financial dashboard for rent collections, tenant payment statuses, and verification.
- **Responsibilities:**
  - Displays dynamic summary cards (`Total Expected`, `Collected`, `Pending Balance`).
  - Overdue banner with quick bulk-reminder triggers.
  - Search and filter tabs (`All`, `Paid`, `Pending`, `Partial`, `Overdue`).
  - Renders list of `OwnerTenantPaymentCard` components.
  - Manages modal visibility for Bank/UPI setup, screenshot verification, partial remaining balances, and custom WhatsApp/SMS payment reminders.

#### 2. Payment Subcomponents (`components/`)
- `OwnerPaymentsHeader.tsx`: Top bar displaying month selector, property badge, and bank setup trigger.
- `OwnerPaymentsSummaryCards.tsx`: 3-card horizontal overview for collections.
- `OwnerReminderSection.tsx`: Warning banner alerting owners to overdue rent.
- `OwnerTenantPaymentCard.tsx`: Individual tenant card with phone call trigger, status tag, and action buttons.
- `OwnerPaymentSetupModals.tsx`: Modal to input bank account numbers, IFSC codes, or upload UPI QR codes.
- `OwnerVerificationModals.tsx`: Modal displaying tenant's submitted payment screenshot for owner verification.
- `OwnerRemainingBalanceModals.tsx`: Modal to record partial cash/online payments and adjust remaining balance.
- `OwnerReminderModals.tsx`: Modal to compose and send WhatsApp or SMS rent reminder messages.

---

### 2.5 Global Context State Engines (`src/context/`)

1. **`BookingContext.tsx` (`src/context/BookingContext.tsx`):**  
   Provides real-time unread count badges and refresh triggers for advance bookings and vacate requests across bottom tabs and settings rows.

2. **`OwnerAccountContext.tsx` (`src/context/OwnerAccountContext.tsx`):**  
   Manages multi-property state: `accounts` array, `selectedAccount`, `switchAccount(id)`, and token synchronization.

3. **`IssuesContext.tsx` (`src/context/IssuesContext.tsx`):**  
   Fetches and caches live maintenance ticket counts (`counts.pending`, `counts.resolved`), rendering notification badges on the `Issues` bottom tab icon.

4. **`MaintenanceContext.tsx` (`src/context/MaintenanceContext.tsx`):**  
   Provides `maintenanceMode` ("READ_ONLY" vs "ACTIVE") to prevent destructive write actions when the backend is undergoing scheduled maintenance.

5. **`AuthContext.tsx` (`src/context/AuthContext.tsx`):**  
   Manages owner and tenant auth tokens (`token`, `role`, `user`, `logout()`).

6. **`LanguageContext.tsx` (`src/utils/LanguageContext.tsx`):**  
   Provides localization function `t(key)` supporting English, Telugu, Hindi, and other regional languages.

---

## 3. Master Navigation & Route Flow Registry

The following table provides the exhaustive map of every UI button/trigger, source file, route name, target component, and parameters passed:

| UI Trigger Element | Source File | Trigger Action | Route Name in Navigator | Target Screen Component | Parameters Passed |
|:---|:---|:---|:---|:---|:---|
| **Avatar / Camera Badge** | `OwnerAccountHeader.tsx` | Tap avatar or badge | *Opens Modal* | `OwnerProfileEditModal` | `None` |
| **"Edit Profile Details"** | `OwnerProfileEditModal.tsx` | Tap button | `OwnerEditProfile` | `OwnerEditProfileScreen` | `None` |
| **"Edit Building"** | `OwnerQuickActionsSection.tsx` | Tap button | `Home` | `OwnerDashboardScreen` | `{ editMode: true, ts: Date.now() }` |
| **"Tenants"** | `OwnerQuickActionsSection.tsx` | Tap button | `Tenants` | `TenantsScreen` | `None` |
| **"Add Expense"** | `OwnerQuickActionsSection.tsx` | Tap button | `AddExpense` | `OwnerExpenseScreen` | `None` |
| **"Upload Images"** | `OwnerQuickActionsSection.tsx` | Tap button | *Opens Modal* | `OwnerPropertyImagesModal` | `{ ownerPhone }` |
| **"Switch Property" Pill** | `OwnerManageAccountsSection.tsx` | Tap pill | *Opens Modal* | `OwnerAccountSwitcherModal` | `None` |
| **"Add Another Property"** | `OwnerManageAccountsSection.tsx` | Tap row | `OwnerRegistrationScreen` | `RegisterScreen` | `{ isAddingAccount: true }` |
| **Advance Booking Requests** | `OwnerAccountSettingsSection.tsx` | Tap row | `OwnerAdvanceBookingRequests` | `OwnerAdvanceBookingRequestsScreen` | `None` |
| **Vacate Requests** | `OwnerAccountSettingsSection.tsx` | Tap row | `OwnerVacateRequests` | `OwnerVacateRequestsScreen` | `None` |
| **Expenses History** | `OwnerAccountSettingsSection.tsx` | Tap row | `OwnerExpenseHistory` | `OwnerExpenseScreen` | `None` |
| **Payment History** | `OwnerAccountSettingsSection.tsx` | Tap row | `OwnerPaymentHistory` | `OwnerPaymentHistoryScreen` | `{ phone: editableOwner.phone }` |
| **Languages** | `OwnerAccountSettingsSection.tsx` | Tap row | *Opens Modal* | `LanguageSelector` | `None` |
| **Logout** | `OwnerAccountSettingsSection.tsx` | Tap row & Confirm | `RoleSelection` | `RoleSelectionScreen` | `{ skipSplash: true }` |
| **Bank / UPI Setup** | `OwnerPaymentsHeader.tsx` | Tap setup icon | *Opens Modal* | `OwnerPaymentSetupModals` | `None` |
| **Verify Payment Slip** | `OwnerTenantPaymentCard.tsx` | Tap verify button | *Opens Modal* | `OwnerVerificationModals` | `{ paymentRecord }` |
| **Adjust Balance** | `OwnerTenantPaymentCard.tsx` | Tap adjust button | *Opens Modal* | `OwnerRemainingBalanceModals` | `{ paymentRecord }` |
| **Send Reminder** | `OwnerTenantPaymentCard.tsx` | Tap reminder button | *Opens Modal* | `OwnerReminderModals` | `{ tenantRecord }` |
| **Generate Payment PDF** | `OwnerPaymentHistoryScreen.tsx` | Tap PDF header icon | Native Print & Share | `expo-print` + `expo-sharing` | `None` |

---

## 4. Visual Navigation Architecture

```mermaid
flowchart TD
    App["App.tsx (Root Stack Navigator)"] --> Splash["SplashScreen"]
    App --> Role["RoleSelectionScreen"]
    App --> OwnerTabs["OwnerTabNavigator (Bottom Tabs)"]
    
    subgraph OwnerTabNavigator
        HomeTab["Home: OwnerDashboardScreen"]
        IssuesTab["Issues: OwnerIssuesScreen"]
        PaymentsTab["Payments: OwnerPaymentsScreen"]
        AccountTab["Account: OwnerAccountScreen"]
    end
    
    AccountTab --> SubModals["Modals Layer"]
    SubModals --> M1["OwnerAccountSwitcherModal"]
    SubModals --> M2["OwnerAddAccountModal"]
    SubModals --> M3["OwnerPropertyImagesModal"]
    SubModals --> M4["OwnerProfileEditModal"]
    SubModals --> M5["OwnerAiAssistantModal"]
    
    AccountTab --> StackNav["Root Stack Navigation"]
    StackNav --> S1["OwnerAdvanceBookingRequestsScreen"]
    StackNav --> S2["OwnerVacateRequestsScreen"]
    StackNav --> S3["OwnerExpenseScreen"]
    StackNav --> S4["OwnerPaymentHistoryScreen"]
    StackNav --> S5["OwnerEditProfileScreen"]
    StackNav --> S6["OwnerRegistrationScreen (Add Property)"]
    
    PaymentsTab --> PayModals["Payment Modals Layer"]
    PayModals --> PM1["OwnerPaymentSetupModals"]
    PayModals --> PM2["OwnerVerificationModals"]
    PayModals --> PM3["OwnerRemainingBalanceModals"]
    PayModals --> PM4["OwnerReminderModals"]
```

---

## 5. CSS / Stylesheet Separation & Design System Rule

All styling in `rennto-mobile` strictly follows the **Zero Inline Styles** and **Dedicated Stylesheet File** standard:

1. **Separation Rule:**  
   Every screen file (e.g., `OwnerAdvanceBookingRequestsScreen.tsx`) has a matching styles file (e.g., `OwnerAdvanceBookingRequestsScreen.styles.ts`).  
   No `StyleSheet.create({...})` blocks are allowed inside the component TSX file.
2. **Central Design Tokens:**  
   All colors, borders, and theme values import from `src/theme/colors.ts`:
   - `PRIMARY`: `#4A00E0` (Deep vibrant royal purple)
   - `SECONDARY`: `#8E2DE2` (Electric violet)
   - `TEXT_PRIMARY`: `#1E1B4B` (High-contrast deep navy)
   - `TEXT_SECONDARY`: `#6B7280` (Muted gray)
   - `SUCCESS`: `#10B981` (Vibrant emerald green)
   - `BACKGROUND`: `#FFFFFF` (Crisp white canvas)
3. **Consolidated Re-exports:**  
   `OwnerAccountScreen.styles.ts` exports its own styles as `default` while also re-exporting the styles of all sub-screens, allowing clean single-line imports when needed.

---

## 6. Verification & Quality Assurance

- **Line Count Compliance:** `OwnerAccountScreen.tsx` is at **696 lines** (within the 500–700 line requirement).
- **TypeScript Health:** All Owner Account screens, subcomponents, and stylesheets compile with 0 errors.
- **Runtime Tested:** Verified with running Expo development server (`npx expo start -c`).
