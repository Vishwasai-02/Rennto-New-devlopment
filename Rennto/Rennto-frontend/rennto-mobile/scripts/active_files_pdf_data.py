# Data definitions for generate_final_active_files_pdf.py

NAV_MATRIX_ROWS = [
    (
        "Cold Boot (OS)",
        "App launch",
        "Splash Screen",
        "Native OS boots with white (<code>#FFFFFF</code>) splash defined in <code>app.json</code>. <code>App.tsx</code> holds native splash until React mounts."
    ),
    (
        "Splash Screen",
        "Session evaluation (Fresh install)",
        "Onboarding Screen",
        "<code>navigation.replace('Onboarding')</code>. Native splash dismissed via <code>ExpoSplashScreen.hideAsync()</code>."
    ),
    (
        "Splash Screen",
        "Session evaluation (Onboarding completed previously)",
        "RoleSelection Screen",
        "<code>navigation.replace('RoleSelection')</code>. Bypasses onboarding slides directly if <code>hasCompletedGeneralOnboarding == true</code>."
    ),
    (
        "Onboarding Screen",
        "Press 'Skip' button (any slide)",
        "RoleSelection Screen",
        "<code>handleSkip()</code> invokes <code>completeGeneralOnboarding()</code> and calls <code>navigation.replace('RoleSelection')</code>."
    ),
    (
        "Onboarding Screen",
        "Press 'Get Started' (final slide)",
        "RoleSelection Screen",
        "<code>handleNext()</code> triggers completion and calls <code>navigation.replace('RoleSelection')</code>."
    ),
    (
        "RoleSelection Screen",
        "Press 'Continue as Owner' or 'Continue as Tenant'",
        "STAYS ON RoleSelection (Terminal Boundary)",
        "<code>handleSelectRole(role)</code> calls <code>selectRole(role)</code> in <code>useOnboardingSession</code> to store selection in <code>AsyncStorage</code>. <b>Does not navigate anywhere</b>, preventing crashes into unmounted screens."
    ),
    (
        "RoleSelection Screen",
        "Press '[DEV] Clear Storage' button",
        "Splash Screen",
        "<code>handleDevReset()</code> executes <code>resetOnboarding()</code> to wipe AsyncStorage keys and calls <code>navigation.replace('Splash')</code> for testing."
    ),
]

ACTIVE_FILES = [
    (
        "app.json",
        "Native OS Configuration",
        "app.json",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\app.json",
        "Configures OS-level splash screen, status bar, and package bundle identifiers for iOS & Android.",
        "Defines the initial native window state prior to JavaScript boot. Dictates status bar styling and full-bleed layout.",
        "• <code>splash</code>: <code>#FFFFFF</code> background, <code>./assets/rennto-icons/rennto_icon.png</code> with <code>contain</code>.<br/>"
        "• <code>androidStatusBar</code>: <code>barStyle: dark-content</code>, <code>backgroundColor: #FFFFFF</code>, <code>translucent: false</code>.<br/>"
        "• <code>plugins</code>: <code>expo-splash-screen</code> with <code>imageWidth: 160</code>."
    ),
    (
        "App.tsx",
        "Application Root Entry Point",
        "App.tsx",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\App.tsx",
        "Top-level root component. Initializes SafeAreaProvider, NavigationContainer, and the Native Stack Navigator.",
        "Mounts the primary <code>RootStackParamList</code> with 3 screens: <code>Splash</code> (initial), <code>Onboarding</code>, and <code>RoleSelection</code>.",
        "• Calls <code>ExpoSplashScreen.preventAutoHideAsync().catch(() => {})</code> at top-level.<br/>"
        "• Defines <code>navTheme</code> with pure white background and <code>primary: #581C87</code>.<br/>"
        "• Renders <code>Stack.Navigator</code> with <code>screenOptions={{ headerShown: false, animation: 'fade' }}</code>."
    ),
    (
        "navigation.types.ts",
        "Navigation Layer Types",
        "src/navigation/navigation.types.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\navigation\\navigation.types.ts",
        "Strict TypeScript param list contract for React Navigation. Guarantees compile-time type safety for route params.",
        "Restricts all navigation actions across the app to strictly <code>Splash</code>, <code>Onboarding</code>, or <code>RoleSelection</code>.",
        "• <code>export type RootStackParamList = { Splash: undefined; Onboarding: undefined; RoleSelection: undefined; };</code><br/>"
        "• Exports <code>RootStackScreenProps&lt;T&gt;</code> helper using <code>NativeStackScreenProps</code>."
    ),
    (
        "SplashScreen.tsx",
        "Presentation (Screen)",
        "src/presentation/screens/splash/SplashScreen.tsx",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\presentation\\screens\\splash\\SplashScreen.tsx",
        "Displays the animated Rennto logo upon React mounting, dismisses the native splash screen, and routes the user.",
        "Navigates to <code>Onboarding</code> (if fresh user) or <code>RoleSelection</code> (if onboarding previously completed).",
        "• Uses <code>useOnboardingSession()</code> hook to load stored session.<br/>"
        "• Runs spring scale & fade-in animations on <code>RenntoLogo</code>.<br/>"
        "• Calls <code>ExpoSplashScreen.hideAsync().catch(() => {})</code> inside <code>useEffect</code>.<br/>"
        "• Routes via <code>navigation.replace(destination)</code> determined by <code>OnboardingRules.resolveLaunchDestination(session)</code>."
    ),
    (
        "OnboardingCarouselScreen.tsx",
        "Presentation (Screen)",
        "src/presentation/screens/onboarding/OnboardingCarouselScreen.tsx",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\presentation\\screens\\onboarding\\OnboardingCarouselScreen.tsx",
        "Full-screen 3-step onboarding walkthrough carousel with auto-advance timer, progress dots, and Skip/Next actions.",
        "Transitions directly to <code>RoleSelection</code> upon pressing 'Skip' or 'Get Started' on the last slide.",
        "• Embeds <code>FlatList</code> with horizontal paging and <code>onMomentumScrollEnd</code> index tracking.<br/>"
        "• Implements 3000ms auto-scroll timer via <code>setInterval</code> with auto-cancellation on manual touch.<br/>"
        "• Handles 'Skip' via <code>handleSkip()</code> and 'Next' via <code>handleNext()</code>.<br/>"
        "• Renders <code>PaginationDots</code> and <code>GradientCTAButton</code>."
    ),
    (
        "RoleSelectionScreen.tsx",
        "Presentation (Screen)",
        "src/presentation/screens/role-selection/RoleSelectionScreen.tsx",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\presentation\\screens\\role-selection\\RoleSelectionScreen.tsx",
        "Hero role selection screen offering 'Property Owner' and 'Tenant / Renter' entry cards, with developer storage reset.",
        "<b>Deliberate Terminal Boundary:</b> Saves selected role to session storage without navigating. Dev reset navigates to <code>Splash</code>.",
        "• Displays <code>AmbientBubbles</code> floating header, <code>RenntoLogo</code>, and tagline.<br/>"
        "• Renders 2 <code>RoleSelectCard</code> components (Owner and Tenant).<br/>"
        "• <code>handleSelectRole(role)</code> calls <code>selectRole(role)</code> to persist choice in <code>AsyncStorage</code>.<br/>"
        "• <code>handleDevReset()</code> clears storage and calls <code>navigation.replace('Splash')</code> for testing."
    ),
    (
        "OnboardingSlideCard.tsx",
        "Presentation (Component)",
        "src/presentation/components/onboarding/OnboardingSlideCard.tsx",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\presentation\\components\\onboarding\\OnboardingSlideCard.tsx",
        "Slide renderer for each step. Employs top-anchored 682×1024 illustration scaling to eliminate cropped heads or badges.",
        "Visual component within carousel; emits no direct navigation events.",
        "• Solves top-crop bug: uses <code>justifyContent: 'flex-start'</code> and proportional height <code>Math.round(width * (1024 / 682))</code>.<br/>"
        "• Displays slide badge (pill), bold title, and descriptive subtitle.<br/>"
        "• Resolves slide image via <code>resolveAsset(step.imageKey)</code> from central asset registry."
    ),
    (
        "RoleSelectCard.tsx",
        "Presentation (Component)",
        "src/presentation/components/role-selection/RoleSelectCard.tsx",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\presentation\\components\\role-selection\\RoleSelectCard.tsx",
        "Interactive spring card for selecting Owner or Tenant role with active border highlight and checkmark indicator.",
        "Triggers the parent screen's <code>onSelectRole</code> handler when pressed.",
        "• Implements spring scale feedback using <code>Animated.Value(1)</code> on press in/out.<br/>"
        "• Renders role badge, title, description, and linear gradient highlights.<br/>"
        "• Includes accessibility labels and <code>testID</code> for automated testing."
    ),
    (
        "Common UI Components",
        "Presentation (Design System)",
        "src/presentation/components/common/...",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\presentation\\components\\common\\",
        "Shared atomic components forming the Rennto Mobile Design System.",
        "Buttons and controls invoke callback functions passed down from parent screens.",
        "• <code>RenntoLogo.tsx</code>: Supports 'light', 'dark', and 'white' variants, rendering <code>assets/rennto-icons/rennto_icon.png</code>.<br/>"
        "• <code>PaginationDots.tsx</code>: Smoothly expands active dot width from 6px to 22px.<br/>"
        "• <code>GradientCTAButton.tsx</code>: Touchable button wrapped in <code>LinearGradient</code> with loading indicator.<br/>"
        "• <code>AmbientBubbles.tsx</code>: Soft purple decorative gradient circles positioned absolutely in screen headers."
    ),
    (
        "colors.ts",
        "Presentation (Theme)",
        "src/presentation/theme/colors.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\presentation\\theme\\colors.ts",
        "Design system color tokens, gradient pairs, and elevation shadows.",
        "Theme tokens used by all UI components for consistent brand styling.",
        "• Primary brand colors: <code>PRIMARY = '#581C87'</code>, <code>SECONDARY = '#7E22CE'</code>, <code>ACCENT = '#9333EA'</code>.<br/>"
        "• Neutral palette: <code>BACKGROUND = '#FFFFFF'</code>, <code>SURFACE = '#F8FAFC'</code>, <code>TEXT_PRIMARY = '#172521'</code>.<br/>"
        "• Gradients: <code>BRAND_GRADIENT = ['#581C87', '#7E22CE']</code>."
    ),
    (
        "OnboardingStep.ts",
        "Domain Layer (Entity)",
        "src/domain/onboarding/entities/OnboardingStep.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\domain\\onboarding\\entities\\OnboardingStep.ts",
        "Domain entity model representing an individual onboarding slide and its visual/content properties.",
        "Encapsulates step metadata rendered by <code>OnboardingSlideCard.tsx</code>.",
        "• <code>interface OnboardingStepProps</code>: <code>id, order, title, subtitle, badge, imageKey, iconName, highlightPoints, ctaLabel</code>.<br/>"
        "• <code>class OnboardingStep</code>: Immutable instance initialized via constructor props, guaranteeing clean domain integrity."
    ),
    (
        "OnboardingSession.ts",
        "Domain Layer (Entity)",
        "src/domain/onboarding/entities/OnboardingSession.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\domain\\onboarding\\entities\\OnboardingSession.ts",
        "Domain entity tracking whether onboarding was completed and which role was selected by the user.",
        "Evaluated by <code>SplashScreen</code> to determine whether to route to <code>Onboarding</code> or <code>RoleSelection</code>.",
        "• Properties: <code>hasCompletedGeneralOnboarding: boolean</code>, <code>selectedRole: UserRoleType | null</code>.<br/>"
        "• Methods: <code>completeGeneralOnboarding()</code>, <code>selectRole(role)</code>, <code>reset()</code> returning fresh copies."
    ),
    (
        "onboardingRules.ts",
        "Domain Layer (Business Rules)",
        "src/domain/onboarding/rules/onboardingRules.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\domain\\onboarding\\rules\\onboardingRules.ts",
        "Pure business rules determining launch destinations and post-selection routing logic.",
        "Directs the navigation decisions of <code>SplashScreen</code> and <code>RoleSelectionScreen</code>.",
        "• <code>resolveLaunchDestination(session)</code>: Returns <code>'Onboarding'</code> if not completed, else <code>'RoleSelection'</code>.<br/>"
        "• <code>resolveScreenAfterRoleSelect(role)</code>: Strictly returns <code>'RoleSelection'</code>, reinforcing the terminal boundary."
    ),
    (
        "IOnboardingConfigRepository.ts",
        "Domain Layer (Port)",
        "src/domain/onboarding/ports/IOnboardingConfigRepository.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\domain\\onboarding\\ports\\IOnboardingConfigRepository.ts",
        "Inversion of Control port for reading onboarding slides, hero banners, and button copy.",
        "Defines contract implemented by <code>OnboardingConfigLoader.ts</code>.",
        "• <code>interface RoleScreenHeroContent</code>: <code>eyebrow, headlineLine1, headlineLine2, description, bottomCardBadge, bottomCardSubtitle, trustFooter</code>.<br/>"
        "• <code>interface NavigationLabels</code>: <code>skip, next, getStarted, continue, back</code>.<br/>"
        "• <code>interface IOnboardingConfigRepository</code>: <code>getStepsByFlow()</code>, <code>getRoleOptions()</code>, <code>getRoleScreenHeroContent()</code>, <code>getNavigationLabels()</code>."
    ),
    (
        "IOnboardingStorageRepository.ts",
        "Domain Layer (Port)",
        "src/domain/onboarding/ports/IOnboardingStorageRepository.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\domain\\onboarding\\ports\\IOnboardingStorageRepository.ts",
        "Inversion of Control port for persisting onboarding session state to disk.",
        "Defines contract implemented by <code>AsyncStorageOnboardingRepository.ts</code>.",
        "• <code>interface IOnboardingStorageRepository</code>: <code>getSession(): Promise&lt;OnboardingSession&gt;</code>, <code>saveSession(session): Promise&lt;void&gt;</code>, <code>clearSession(): Promise&lt;void&gt;</code>."
    ),
    (
        "useOnboardingSession.ts",
        "Application Layer (Hook)",
        "src/application/onboarding/hooks/useOnboardingSession.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\application\\onboarding\\hooks\\useOnboardingSession.ts",
        "Reactive React hook bridging presentation screens to application use cases and storage.",
        "Provides state and dispatcher actions triggering screen navigation transitions.",
        "• State: <code>session: OnboardingSession</code>, <code>isLoading: boolean</code>.<br/>"
        "• Methods: <code>completeGeneralOnboarding()</code>, <code>selectRole(role)</code>, <code>resetOnboarding()</code>.<br/>"
        "• Instantiates use-cases and executes asynchronous state transitions with error handling."
    ),
    (
        "Application Use Cases",
        "Application Layer (Use Cases)",
        "src/application/onboarding/use-cases/...",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\application\\onboarding\\use-cases\\",
        "Granular Single Responsibility use cases executing discrete business workflows.",
        "Invoked by <code>useOnboardingSession</code> during user interactions.",
        "• <code>GetOnboardingStateUseCase.ts</code>: Loads session from repository.<br/>"
        "• <code>CompleteGeneralOnboardingUseCase.ts</code>: Marks general onboarding completed.<br/>"
        "• <code>SelectRoleUseCase.ts</code>: Saves user's selected role in repository.<br/>"
        "• <code>ResetOnboardingUseCase.ts</code>: Wipes storage for clean test resetting."
    ),
    (
        "AsyncStorageOnboardingRepository.ts",
        "Infrastructure (Storage)",
        "src/infrastructure/storage/AsyncStorageOnboardingRepository.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\infrastructure\\storage\\AsyncStorageOnboardingRepository.ts",
        "AsyncStorage adapter implementing <code>IOnboardingStorageRepository</code> for persistent mobile storage.",
        "Stores persistent state determining next launch screen.",
        "• Keys: <code>@rennto:onboarding_completed</code> and <code>@rennto:selected_role</code>.<br/>"
        "• Implements <code>getSession()</code>, <code>saveSession()</code>, and <code>clearSession()</code>.<br/>"
        "• Full try/catch error handling with graceful fallback to default session."
    ),
    (
        "assetRegistry.ts",
        "Infrastructure (Assets)",
        "src/infrastructure/assets/assetRegistry.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\infrastructure\\assets\\assetRegistry.ts",
        "Centralized type-safe asset registry resolving brand marks and illustration images.",
        "Provides images required by Splash, Onboarding cards, and Role Selection screens.",
        "• <code>ASSET_REGISTRY</code>: Maps <code>stay_smart</code>, <code>stay_in_control</code>, <code>stay_connected</code>, <code>rennto_icon</code>, <code>rennto_logo</code>, <code>app_adaptive</code>.<br/>"
        "• Exports <code>resolveAsset(key: string)</code> with automatic fallback to prevent crashes."
    ),
    (
        "OnboardingConfigLoader.ts",
        "Infrastructure (Config)",
        "src/infrastructure/config/OnboardingConfigLoader.ts",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\infrastructure\\config\\OnboardingConfigLoader.ts",
        "Config adapter implementing <code>IOnboardingConfigRepository</code>, reading from <code>onboarding.content.json</code>.",
        "Supplies copy, steps, and options displayed on Onboarding and Role Selection screens.",
        "• Parses structured JSON containing localized step titles, subtitles, and badges.<br/>"
        "• Maps raw JSON arrays to domain <code>OnboardingStep</code> entity instances."
    ),
    (
        "apiClient.ts & authApi.ts",
        "Services & Network Layer",
        "src/services/api/...",
        "d:\\Rennto-Platform\\Rennto\\Rennto\\Rennto-frontend\\rennto-mobile\\src\\services\\api\\",
        "Pre-configured Axios client pointing to Rennto backend API endpoints.",
        "Foundation for forthcoming authenticated owner and tenant feature screens.",
        "• <code>apiClient.ts</code>: Axios client with <code>baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000/api/v1'</code>.<br/>"
        "• <code>authApi.ts</code>: Service definitions for authentication and token exchange."
    ),
]

PURGED_DATA_ROWS = [
    (
        "Unmounted Auth Screens",
        "src/screens/auth/LoginScreen.tsx<br/>src/screens/auth/RegisterScreen.tsx",
        "Removed to prevent accidental routing crashes; active flow cleanly terminates at Role Selection."
    ),
    (
        "Unmounted Profile Screen",
        "src/screens/profile/ProfileScreen.tsx",
        "Dead mock screen outside active onboarding scope."
    ),
    (
        "Legacy Role Workspaces",
        "src/app/tenant-mobile/ (5 screens)<br/>src/app/owner-mobile/ (4 screens)",
        "Inactive mock workspace screens superseded by upcoming production feature modules."
    ),
    (
        "Legacy UI & Theme",
        "src/components/UI.tsx<br/>src/theme.ts",
        "Obsolete legacy components replaced by clean presentation design system in src/presentation/theme/colors.ts."
    ),
    (
        "Scaffold Folders",
        "src/config/, src/constants/, src/context/, src/hooks/, src/localization/, src/store/, src/types/, src/utils/, src/validation/",
        "Pruned empty folders that contained only placeholder README files."
    ),
]

SIGNOFF_DATA_ROWS = [
    ("TypeScript Compiler", "npm run typecheck (tsc --noEmit)", "PASS — 0 errors, clean exit code 0"),
    ("Metro Bundler (Android)", "npx expo export --platform android", "PASS — 935 modules resolved cleanly"),
    ("Asset Resolution", "assets/rennto-icons/ verification", "PASS — Folder renamed, 0 missing assets"),
    ("Illustration Aspect Ratio", "682×1024 top-anchored layout", "PASS — Zero cropping of heads or badges"),
    ("End-to-End Automation", "Maestro E2E suite (onboarding-flow.yaml)", "PASS — All elements covered with unique testID"),
]

