# Rennto Platform — Owner Account Architecture, Navigation & File Structure Guide

> **Comprehensive Technical Documentation**  
> Covers the full modular architecture, file purposes, absolute & relative paths, complete navigation routing, CSS separation, state management, and backend API contracts for the **Owner Account Domain** in `rennto-mobile`.

---

## 1. Architectural Overview & Design Pattern

The Owner Account module previously existed as a 1,292-line monolithic file containing screen logic, financial animations, multiple modals, draggable AI components, and five separate sub-screens.

To achieve maintainability, strict separation of concerns, and keep the main screen strictly within the **500–700 lines** production requirement, the module was refactored into a **5-tier decoupled architecture**:

```
┌────────────────────────────────────────────────────────────────────────┐
│                      0. Root Navigators & App                          │
│               App.tsx  •  RootStackParamList  •  OwnerTabNavigator     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                    1. Main Screen Controller                           │
│                     OwnerAccountScreen.tsx (696 lines)                │
└───────┬───────────────────────────┬───────────────────────────┬────────┘
        │                           │                           │
┌───────▼────────────────┐ ┌────────▼────────────────┐ ┌────────▼────────┐
│  2. Modular Sections   │ │   3. Modals & Sheets    │ │4. Nav Screens   │
│  • OwnerAccountHeader  │ │ • AccountSwitcherModal  │ │ • Adv Booking   │
│  • FinancialSummary    │ │ • AddAccountModal       │ │ • Vacate Req    │
│  • QuickActions        │ │ • PropertyImagesModal   │ │ • Expense       │
│  • ManageAccounts      │ │ • ProfileEditModal      │ │ • PaymentHist   │
│  • AccountSettings     │ │ • AiAssistantModal      │ │ • EditProfile   │
└────────────────────────┘ └─────────────────────────┘ └────────┬────────┘
                                                                │
┌───────────────────────────────────────────────────────────────▼────────┐
│                       5. Separated CSS Styles                          │
│           Each screen & component has a dedicated .styles.ts           │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Complete Folder & File Structure

```
rennto-mobile/
├── App.tsx                                                        # Root Stack Navigator & Context Providers
├── src/
│   ├── navigation/
│   │   ├── navigation.types.ts                                   # RootStackParamList route definitions
│   │   └── OwnerTabNavigator.tsx                                 # Fixed Bottom Tab Dock (Home, Issues, Payments, Account)
│   ├── context/
│   │   ├── BookingContext.tsx                                    # Advance bookings & vacate request notification triggers
│   │   ├── OwnerAccountContext.tsx                               # Multi-property accounts switching & authentication context
│   │   └── MaintenanceContext.tsx                                # Scheduled maintenance read-only mode context
│   ├── theme/
│   │   └── colors.ts                                             # Design system color tokens (PRIMARY, SUCCESS, TEXT, etc.)
│   └── app/
│       └── owner-mobile/
│           └── screens/
│               └── account/
│                   ├── index.ts                                  # Barrel export for all account screens and styles
│                   ├── OwnerAccountScreen.tsx                    # Primary Account Dashboard Screen (696 lines)
│                   ├── OwnerAccountScreen.styles.ts              # Primary Account Screen StyleSheet & Re-exports
│                   │
│                   ├── components/                               # Modular Screen Sections & Subcomponents
│                   │   ├── OwnerAccountHeader.tsx                # Gradient Hero, Avatar, Camera Icon, Role Badge
│                   │   ├── OwnerFinancialSummarySection.tsx      # Income/Expense Cards, Net Profit, Coin Jump Flow Layer
│                   │   ├── OwnerQuickActionsSection.tsx          # Quick action buttons grid (Building, Tenants, Expense, Images)
│                   │   ├── OwnerManageAccountsSection.tsx        # Active Property Card & Switch/Add triggers
│                   │   ├── OwnerAccountSettingsSection.tsx       # Settings menu rows list
│                   │   ├── OwnerAccountModals.tsx                # Switcher, Add Account, Property Images Modals
│                   │   ├── OwnerProfileEditModal.tsx             # Photo picker & edit profile sheet modal
│                   │   ├── OwnerAiAssistantModal.tsx             # Draggable AI Assistant FAB & Chat modal
│                   │   └── OwnerAccountSubcomponents.tsx         # Atomic FinanceCard, QuickActionBtn, SettingsRow
│                   │
│                   ├── OwnerAdvanceBookingRequestsScreen.tsx     # Advance Booking Requests Screen
│                   ├── OwnerAdvanceBookingRequestsScreen.styles.ts# Styles for Advance Booking Requests
│                   │
│                   ├── OwnerVacateRequestsScreen.tsx             # Tenant Vacate Requests Screen
│                   ├── OwnerVacateRequestsScreen.styles.ts       # Styles for Vacate Requests
│                   │
│                   ├── OwnerExpenseScreen.tsx                    # Add / Edit Property Expense Screen
│                   ├── OwnerExpenseScreen.styles.ts              # Styles for Expense Screen
│                   │
│                   ├── OwnerPaymentHistoryScreen.tsx             # Payment Ledger & PDF Report Screen
│                   ├── OwnerPaymentHistoryScreen.styles.ts       # Styles for Payment History
│                   │
│                   ├── OwnerEditProfileScreen.tsx                # Edit Owner & Property Details Screen
│                   └── OwnerEditProfileScreen.styles.ts          # Styles for Edit Profile
```

---

## 3. Detailed File-by-File Purpose & Specification

### 3.1 Primary Account Dashboard Screen

#### **`OwnerAccountScreen.tsx`**
- **File Path (Relative):** `src/app/owner-mobile/screens/account/OwnerAccountScreen.tsx`
- **File Path (Absolute):** `c:\Users\91888\Desktop\abhirenntoo\Rennto-platform\Rennto\Rennto-frontend\rennto-mobile\src\app\owner-mobile\screens\account\OwnerAccountScreen.tsx`
- **Lines of Code:** **696 lines** (conforms to the 500–700 line specification).
- **Purpose:** Acts as the primary controller for the Owner Account tab. Manages profile state, financial calculations, looping coin animation coordinates, multi-account synchronization, and orchestrates modular subcomponents.
- **Key State Variables:**
  - `payments`, `expenses`, `totalIncome`, `totalExpenses`, `netProfit`: Financial summary figures.
  - `editableOwner`, `profileImage`: Profile details with cache-busting timestamp URLs.
  - `aiPan`, `aiPanResponder`: Draggable animated vector XY coordinates for the AI FAB.
  - `coinsAnim`: Array of 4 animated coins performing the Income -> Expenses -> Net Profit arc jump.
  - `profitPulseAnim`, `profitGlowOpacity`: Coordinated pulse/glow animations when coins land in profit.
- **Backend Endpoints Consumed:**
  - `GET /api/owner_data/{ownerId}/` — Fetches step 1 owner details and step 2 property details.
  - `GET /api/owner-payments/{ownerId}/` — Fetches real-time rent payment records.
  - `GET /api/owner-expenses/{ownerId}/` — Fetches recorded expenses list.
  - `POST /api/owner_profile_update/{ownerId}/` — Uploads profile image via `multipart/form-data`.

---

### 3.2 Modular Components (in `components/`)

#### 1. **`OwnerAccountHeader.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountHeader.tsx`
- **Purpose:** Renders the vibrant purple gradient header, owner avatar with fallback initial, camera edit badge, owner name, and property type role badge (`Hostel Owner`, `Apartment Owner`, `Commercial Owner`).
- **Props:** `editableOwner`, `profileImage`, `onProfilePress`, `t`.

#### 2. **`OwnerFinancialSummarySection.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerFinancialSummarySection.tsx`
- **Purpose:** Renders the Financial Overview section with:
  1. Section title with interactive sparkles trigger button to replay coin jumps.
  2. `FinanceCard` row for **Income** (`#2563EB`) and **Expenses** (`#DC2626`).
  3. Dynamic **Net Profit** card with green/red gradient, trend icon, and pulse/glow animations.
  4. Non-interactive `flowAnimationLayer` rendering the 4 parabolic jumping animated coins.
- **Props:** `t`, `formatNumber`, `totalIncome`, `totalExpenses`, `netProfit`, `triggerCoinAnimation`, `profitPulseAnim`, `profitGlowOpacity`, `coinsAnim`, layout setters (`setFinanceRowLayout`, `setIncomeLayout`, etc.).

#### 3. **`OwnerQuickActionsSection.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerQuickActionsSection.tsx`
- **Purpose:** 2x2 grid of quick action shortcuts:
  - **Edit Building** (`Home` with `{ editMode: true }`)
  - **Tenants** (`Tenants`)
  - **Add Expense** (`AddExpense`)
  - **Upload Images** (Opens `PropertyImagesModal`)
- **Props:** `t`, `navigation`, `setShowProfileModal`, `setShowPropertyImagesModal`.

#### 4. **`OwnerManageAccountsSection.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerManageAccountsSection.tsx`
- **Purpose:** Single combined card displaying the currently active property (cover photo, name, address, owner role), live switch account pill with total accounts count, and "Add Another Property" action row.
- **Props:** `t`, `accounts`, `selectedAccount`, `editableOwner`, `loadAccounts`, `setShowAccountSwitcher`, `setShowAddAccountModal`, `navigation`.

#### 5. **`OwnerAccountSettingsSection.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountSettingsSection.tsx`
- **Purpose:** Settings menu items routing to sub-screens:
  - **Advance Booking Requests** (`OwnerAdvanceBookingRequests`)
  - **Vacate Requests** (`OwnerVacateRequests`)
  - **Expenses** (`OwnerExpenseHistory`)
  - **Payment History** (`OwnerPaymentHistory`)
  - **Languages** (Opens `LanguageSelector`)
  - **Logout** (Shows confirmation alert, clears AsyncStorage tokens, resets navigation to `RoleSelection`)
- **Props:** `t`, `editableOwnerPhone`, `navigation`, `setShowLangModal`, `handleLogout`.

#### 6. **`OwnerAccountModals.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountModals.tsx`
- **Purpose:** Houses three critical modals:
  1. `OwnerAccountSwitcherModal`: Bottom sheet displaying all logged-in properties with approval/suspension badges, active radio checkmarks, and property switching handler.
  2. `OwnerPropertyImagesModal`: Full-screen modal housing `PropertyImagesUpload`.
  3. `OwnerAddAccountModal`: Centered popup guiding the owner to register a new property in the portfolio (`OwnerRegistrationScreen`).

#### 7. **`OwnerProfileEditModal.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerProfileEditModal.tsx`
- **Purpose:** Bottom action sheet offering camera capture (`takePhoto`), gallery picker (`pickImage`), or navigating to `OwnerEditProfile`.

#### 8. **`OwnerAiAssistantModal.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerAiAssistantModal.tsx`
- **Purpose:** Floating draggable support agent FAB with pan gesture handlers, alongside an interactive chat modal answering property management queries (vacate, add tenant, payments, building layouts, support contact).

#### 9. **`OwnerAccountSubcomponents.tsx`**
- **Path:** `src/app/owner-mobile/screens/account/components/OwnerAccountSubcomponents.tsx`
- **Purpose:** Pure reusable UI primitives: `FinanceCard`, `QuickActionBtn`, and `SettingsRow`.

---

### 3.3 Navigated Sub-Screens (Separated Files)

#### 1. **`OwnerAdvanceBookingRequestsScreen.tsx`**
- **File Path (Relative):** `src/app/owner-mobile/screens/account/OwnerAdvanceBookingRequestsScreen.tsx`
- **File Path (Absolute):** `c:\Users\91888\Desktop\abhirenntoo\Rennto-platform\Rennto\Rennto-frontend\rennto-mobile\src\app\owner-mobile\screens\account\OwnerAdvanceBookingRequestsScreen.tsx`
- **Stylesheet:** `OwnerAdvanceBookingRequestsScreen.styles.ts`
- **Purpose:** Management interface for incoming advance reservations.
- **Key Features:**
  - Tabs: `All`, `Pending`, `Accepted`, `Declined` with real-time counts.
  - Search filter: Search by tenant name, phone, or target property.
  - Optimistic UI updates when accepting (`handleApprove`) or declining (`handleDecline`).
- **APIs Consumed:**
  - `GET /api/hostel-change/all/{storedOwner}/?status=all`
  - `POST /api/hostel-change/approve/{requestId}/`
  - `POST /api/hostel-change/reject/{requestId}/`

#### 2. **`OwnerVacateRequestsScreen.tsx`**
- **File Path (Relative):** `src/app/owner-mobile/screens/account/OwnerVacateRequestsScreen.tsx`
- **File Path (Absolute):** `c:\Users\91888\Desktop\abhirenntoo\Rennto-platform\Rennto\Rennto-frontend\rennto-mobile\src\app\owner-mobile\screens\account\OwnerVacateRequestsScreen.tsx`
- **Stylesheet:** `OwnerVacateRequestsScreen.styles.ts`
- **Purpose:** Review and approve/decline tenant move-out requests.
- **Key Features:**
  - Status badges: `Approved`, `Declined`, `Pending`, `Historical`.
  - Confirmation modals for approval (removes tenant from property) and decline.
  - Displays property name, room/flat number, floor, bed number, request date, and tenant remarks.
- **APIs Consumed:**
  - `GET /api/vacate/requests/?owner_phone={storedOwner}`
  - `POST /api/vacate/request/{requestId}/approve/`
  - `POST /api/vacate/request/{requestId}/decline/`

#### 3. **`OwnerExpenseScreen.tsx`**
- **File Path (Relative):** `src/app/owner-mobile/screens/account/OwnerExpenseScreen.tsx`
- **File Path (Absolute):** `c:\Users\91888\Desktop\abhirenntoo\Rennto-platform\Rennto\Rennto-frontend\rennto-mobile\src\app\owner-mobile\screens\account\OwnerExpenseScreen.tsx`
- **Stylesheet:** `OwnerExpenseScreen.styles.ts`
- **Purpose:** Record new property expenses or edit existing entries.
- **Key Features:**
  - Supports dual modes: `Add Expense` vs `Edit Expense` (via `route.params.expense`).
  - Native DateTimePicker integration (`@react-native-community/datetimepicker`).
  - Maintenance mode protection (`isReadOnly` checks).
- **APIs Consumed:**
  - `POST /api/add-expense/`
  - `PUT /api/update-expense/{expenseId}/`

#### 4. **`OwnerPaymentHistoryScreen.tsx`**
- **File Path (Relative):** `src/app/owner-mobile/screens/account/OwnerPaymentHistoryScreen.tsx`
- **File Path (Absolute):** `c:\Users\91888\Desktop\abhirenntoo\Rennto-platform\Rennto\Rennto-frontend\rennto-mobile\src\app\owner-mobile\screens\account\OwnerPaymentHistoryScreen.tsx`
- **Stylesheet:** `OwnerPaymentHistoryScreen.styles.ts`
- **Purpose:** Ledger of all received rent payments and PDF statement generator.
- **Key Features:**
  - Payment mode badges: UPI (`qr-code-outline`) and Cash (`cash-outline`).
  - Thumbnail screenshot preview modal for verification slips.
  - One-tap PDF generation via `expo-print` and native OS sharing via `expo-sharing`.
- **APIs Consumed:**
  - `GET /api/owner-payments/{phoneToUse}/`

#### 5. **`OwnerEditProfileScreen.tsx`**
- **File Path (Relative):** `src/app/owner-mobile/screens/account/OwnerEditProfileScreen.tsx`
- **File Path (Absolute):** `c:\Users\91888\Desktop\abhirenntoo\Rennto-platform\Rennto\Rennto-frontend\rennto-mobile\src\app\owner-mobile\screens\account\OwnerEditProfileScreen.tsx`
- **Stylesheet:** `OwnerEditProfileScreen.styles.ts`
- **Purpose:** Edit owner profile name, property name, area/location, and profile photo.
- **Key Features:**
  - Image picker from Camera or Photo Library with auto-cropping.
  - KeyboardAwareScrollView for smooth form typing on Android & iOS.
- **APIs Consumed:**
  - `GET /api/owner_data/{phone}/`
  - `PUT /api/owner_profile_update/{phone}/`

---

## 4. Master Navigation & Route Registry

Every button and trigger in `OwnerAccountScreen` is mapped through `App.tsx` Stack Navigator:

| UI Trigger Element | Screen Location | Route Name | Target Component | Params Passed |
|:---|:---|:---|:---|:---|
| **Avatar / Edit Button** | `OwnerAccountHeader` | *Opens Modal* | `OwnerProfileEditModal` | None |
| **"Edit Profile Details"** | `OwnerProfileEditModal` | `OwnerEditProfile` | `OwnerEditProfileScreen` | None |
| **"Edit Building"** | `OwnerQuickActionsSection` | `Home` | `OwnerDashboardScreen` | `{ editMode: true, ts: Date.now() }` |
| **"Tenants"** | `OwnerQuickActionsSection` | `Tenants` | `TenantsScreen` | None |
| **"Add Expense"** | `OwnerQuickActionsSection` | `AddExpense` | `OwnerExpenseScreen` | None |
| **"Upload Images"** | `OwnerQuickActionsSection` | *Opens Modal* | `OwnerPropertyImagesModal` | `{ ownerPhone }` |
| **"Switch Account" Pill** | `OwnerManageAccountsSection`| *Opens Modal* | `OwnerAccountSwitcherModal` | None |
| **"Add Another Property"** | `OwnerManageAccountsSection`| `OwnerRegistrationScreen` | `RegisterScreen` | `{ isAddingAccount: false/true }` |
| **Advance Booking Requests**| `OwnerAccountSettingsSection`| `OwnerAdvanceBookingRequests`| `OwnerAdvanceBookingRequestsScreen` | None |
| **Vacate Requests** | `OwnerAccountSettingsSection`| `OwnerVacateRequests` | `OwnerVacateRequestsScreen` | None |
| **Expenses History** | `OwnerAccountSettingsSection`| `OwnerExpenseHistory` | `OwnerExpenseScreen` | None |
| **Payment History** | `OwnerAccountSettingsSection`| `OwnerPaymentHistory` | `OwnerPaymentHistoryScreen` | `{ phone: editableOwner.phone }` |
| **Languages** | `OwnerAccountSettingsSection`| *Opens Modal* | `LanguageSelector` | None |
| **Logout** | `OwnerAccountSettingsSection`| `RoleSelection` | `RoleSelectionScreen` | `{ skipSplash: true }` |

---

## 5. CSS / Stylesheet Separation Strategy

All CSS styling has been removed from component `.tsx` files and placed in parallel `.styles.ts` files:

| Component / Screen File | Separated Stylesheet File | Key Styles Defined |
|:---|:---|:---|
| `OwnerAccountScreen.tsx` | `OwnerAccountScreen.styles.ts` | Base container, AI FAB & Chat styles, Card wrappers, re-exported sub-styles |
| `OwnerAdvanceBookingRequestsScreen.tsx` | `OwnerAdvanceBookingRequestsScreen.styles.ts` | Search bar, category tabs, request cards, status badges, action buttons |
| `OwnerVacateRequestsScreen.tsx` | `OwnerVacateRequestsScreen.styles.ts` | Details grid, remarks box, modal overlay, approve & decline confirmation cards |
| `OwnerExpenseScreen.tsx` | `OwnerExpenseScreen.styles.ts` | Form card, category input, numeric amount field, date picker, submit button |
| `OwnerPaymentHistoryScreen.tsx` | `OwnerPaymentHistoryScreen.styles.ts` | Header download button, active month banner, payment card, full image viewer modal |
| `OwnerEditProfileScreen.tsx` | `OwnerEditProfileScreen.styles.ts` | Circular avatar container, camera edit badge, form inputs, save & cancel buttons |

---

## 6. Global Contexts & Cross-Component Communication

1. **`BookingContext` (`src/context/BookingContext.tsx`):**  
   Coordinates real-time unread badges and triggers refresh callbacks across `OwnerAdvanceBookingRequestsScreen` and `OwnerVacateRequestsScreen`.
2. **`OwnerAccountContext` (`src/context/OwnerAccountContext.tsx`):**  
   Stores active `selectedAccount`, multi-property accounts array, `switchAccount(id)`, and `loadAccounts()`.
3. **`MaintenanceContext` (`src/context/MaintenanceContext.tsx`):**  
   Provides `maintenanceMode` ("READ_ONLY" vs "ACTIVE") to disable destructive writes during scheduled server maintenance.
4. **`LanguageContext` (`src/utils/LanguageContext.tsx`):**  
   Provides `t(key)` localization translations for English, Telugu, Hindi, etc.
5. **`NetworkContext` (`src/hooks/useNetwork.ts`):**  
   Provides `isConnected` flag; renders fallback `<OfflineView />` when connectivity is unavailable.
