# Rennto Mobile Automation Testing Guide

This document catalogs the automation test IDs (`testID`), accessibility labels, and execution commands for automated QA across **Maestro**, **Appium**, **Detox**, and **Jest / React Native Testing Library**.

---

## 1. Native Splash Screen Specification (White Background)

Real-world commercial mobile apps (e.g. Airbnb, Uber) require a seamless launch sequence:
1. **Native OS Level (`app.json`)**:
   - `splash.backgroundColor`: `#FFFFFF`
   - `splash.image`: `./assets/rennto-icons/rennto_icon.png` (`contain`)
   - `android.splash.backgroundColor`: `#FFFFFF`
   - `ios.splash.backgroundColor`: `#FFFFFF`
   - `android.adaptiveIcon.backgroundColor`: `#FFFFFF`
   - `androidStatusBar.backgroundColor`: `#FFFFFF`, `barStyle: "dark-content"`
2. **Runtime Handshake (`App.tsx` & `SplashScreen.tsx`)**:
   - `ExpoSplashScreen.preventAutoHideAsync()` holds the white native screen while the JS bundle initializes.
   - `ExpoSplashScreen.hideAsync()` smoothly dismisses the native layer once React Native mounts.
   - **Zero black/grey flicker or unstyled flash during cold boot.**

---

## 2. Automation Test IDs Directory

### Splash Screen (`SplashScreen.tsx`)
| Element | `testID` | Selector Type |
|---|---|---|
| Screen Container | `splash-screen` | View |
| Brand Logo Container | `splash-logo-container` | View |
| Rennto Logo | `splash-logo` | Image/View |
| Tagline Text | `splash-tagline` | Text |
| Security Footer | `splash-footer` | Text |

### Onboarding Walkthrough (`OnboardingCarouselScreen.tsx`)
| Element | `testID` | Selector Type |
|---|---|---|
| Screen Container | `onboarding-screen` | SafeAreaView |
| Carousel FlatList | `onboarding-carousel-list` | FlatList |
| Slide Card (indexed) | `onboarding-slide-0`, `onboarding-slide-1`, `onboarding-slide-2` | View |
| Slide Image | `onboarding-slide-{id}-image` | Image |
| Slide Title | `onboarding-slide-{id}-title` | Text |
| Slide Subtitle | `onboarding-slide-{id}-subtitle` | Text |
| Dots Container | `onboarding-dots-container` | View |
| Skip Button | `onboarding-skip-btn` | Button / Pressable |
| Next Button | `onboarding-next-btn` | Button / Pressable |
| Get Started Button | `onboarding-get-started-btn` | Button / Pressable |

### Role Selection Screen (`RoleSelectionScreen.tsx`)
| Element | `testID` | Selector Type |
|---|---|---|
| Screen Container | `role-selection-screen` | LinearGradient |
| Bottom Sheet Card | `role-bottom-card` | Animated.View |
| "Continue as Owner" Card | `role-owner-btn` | Pressable |
| "Continue as Tenant" Card | `role-tenant-btn` | Pressable |
| Dev Reset Storage Button | `dev-reset-storage-btn` | Pressable |
| Trust Footer | `role-trust-footer` | Text |

### Role Feature Tours (`TenantOnboardingScreen.tsx` & `OwnerOnboardingScreen.tsx`)
| Element | `testID` |
|---|---|
| Tenant Screen Container | `tenant-onboarding-screen` |
| Tenant Tour Skip Button | `tenant-tour-skip-btn` |
| Tenant Continue CTA | `tenant-tour-continue-btn` |
| Owner Screen Container | `owner-onboarding-screen` |
| Owner Tour Skip Button | `owner-tour-skip-btn` |
| Owner Continue CTA | `owner-tour-continue-btn` |

### Auth Screen Placeholders (`LoginScreen.tsx` & `RegisterScreen.tsx`)
| Element | `testID` |
|---|---|
| Login Screen Container | `login-screen` |
| Change Role Back Button | `login-back-btn` |
| Return Button | `login-return-btn` |
| Role Badge Indicator | `login-role-badge` |
| Register Screen Container | `register-screen` |
| Register Back Button | `register-back-btn` |

---

## 3. How to Run Automation Tests

### A. Maestro (Recommended for fast mobile E2E)
```bash
# Install Maestro (macOS/Linux or WSL on Windows)
curl -fsSL "https://get.maestro.mobile.dev" | bash

# Run the automated onboarding flow test
maestro test __tests__/e2e/onboarding-flow.yaml
```

### B. Appium Selectors
- **By Accessibility ID / testID**:
  ```python
  driver.find_element(AppiumBy.ACCESSIBILITY_ID, "onboarding-get-started-btn").click()
  driver.find_element(AppiumBy.ACCESSIBILITY_ID, "role-tenant-btn").click()
  ```

### C. Detox Selectors
- **By ID**:
  ```javascript
  await element(by.id('role-owner-btn')).tap();
  await expect(element(by.id('login-screen'))).toBeVisible();
  ```
