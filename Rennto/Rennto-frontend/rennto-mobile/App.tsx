import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { compactExistingAsyncStorage } from './src/services/storage/asyncStorageSafe';
import { tokenStorage } from './src/services/storage/tokenStorage';
import { InitialAppRoute, resolveInitialSession } from './src/services/auth/sessionManager';
import { NavigationContainer, DefaultTheme, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Keep the native white splash screen visible until initial resources are mounted
ExpoSplashScreen.preventAutoHideAsync().catch(() => { });

import { SplashScreen } from './src/presentation/screens/splash/SplashScreen';
import { OnboardingCarouselScreen } from './src/presentation/screens/onboarding/OnboardingCarouselScreen';
import { RoleSelectionScreen } from './src/presentation/screens/role-selection/RoleSelectionScreen';
import { TenantAuthScreen } from './src/presentation/screens/auth/TenantAuthScreen';
import { OwnerAuthScreen } from './src/presentation/screens/auth/OwnerAuthScreen';
import { RegisterScreen } from './src/screens/auth/RegisterScreen';
import {
  TenantHomeScreen,
  HostelDetailsScreen,
  ScheduleVisitScreen,
  SelectRoomBedScreen,
  HostelsScreen,
  ApartmentsScreen,
  CommercialScreen,
} from './src/app/tenant-mobile/screens/home';

// Features integrated from abhi branch
import TenantRegisterScreen from './src/features/auth/screens/TenantRegisterScreen';
import TenantVerificationScreen from './src/features/auth/screens/TenantVerificationScreen';
import TenantIssuesScreen from './src/app/tenant-mobile/screens/issues';
import { TenantServiceDeskScreen } from './src/app/tenant-mobile/screens/service-desk';
import TenantPaymentScreen from './src/app/tenant-mobile/screens/payments';
import { TenantPaymentHistoryScreen } from './src/app/tenant-mobile/screens/payment-history';
import { TenantStayHistoryScreen } from './src/app/tenant-mobile/screens/stay-history';
import TenantProfileScreen, { TenantEditProfileScreen } from './src/features/users/screens/TenantProfileScreen';
import { TenantStayScreen } from './src/app/tenant-mobile/screens/stay';
import { TenantNotificationsScreen } from './src/app/tenant-mobile/screens/notifications';
import { TenantRequestHistoryScreen } from './src/app/tenant-mobile/screens/home/tenantRequestHistoryScreen';
import { TenantVisitHistoryScreen } from './src/app/tenant-mobile/screens/visits';
import OwnerLoginScreen from './src/features/auth/screens/OwnerLoginScreen';

// Owner features integrated from venkatesh branch
import { OwnerDashboardScreen } from './src/app/owner-mobile/screens/dashboard/OwnerDashboardScreen';
import { OwnerApplicationsScreen } from './src/app/owner-mobile/screens/applications/OwnerApplicationsScreen';
import { OwnerOperationsScreen } from './src/app/owner-mobile/screens/operations/OwnerOperationsScreen';
import { OwnerPropertiesScreen } from './src/app/owner-mobile/screens/properties/OwnerPropertiesScreen';
import { IssuesProvider } from './src/context/IssuesContext';
import { BookingProvider } from './src/context/BookingContext';
import { BuildingProvider } from './src/context/BuildingContext';
import { OwnerAccountProvider } from './src/context/OwnerAccountContext';
import { TenantRequestsProvider } from './src/context/TenantRequestsContext';
import { OwnerNotificationsScreen } from './src/app/owner-mobile/screens/notifications';
import { OwnerEditBuildingScreen } from './src/app/owner-mobile/screens/building';

import {
  OwnerAdvanceBookingRequestsScreen,
  OwnerVacateRequestsScreen,
  OwnerExpenseScreen,
  OwnerExpenseHistoryScreen,
  OwnerPaymentHistoryScreen,
  OwnerEditProfileScreen,
  OwnerTenantDetailsScreen,
  OwnerAnnouncementScreen,
} from './src/app/owner-mobile/screens/account';
import { OwnerVisitsScreen } from './src/app/owner-mobile/screens/visits/OwnerVisitsScreen';
import { SupportCenterScreen } from './src/features/support';

import { TenantTabNavigator } from './src/app/tenant-mobile/navigation';
import { OwnerTabNavigator } from './src/app/owner-mobile/navigation';
import { DEFAULT_LANGUAGE_CODE, getSavedLanguage, LanguageProvider } from './src/utils/LanguageContext';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './src/services/query/queryClient';
import { NetworkProvider } from './src/context/NetworkContext';
import { OfflineBanner } from './src/app/components/OfflineBanner';
import { DemoOtpBanner } from './src/app/components/DemoOtpBanner';
import { RootStackParamList } from './src/navigation/navigation.types';
import { RENNTO_THEME } from './src/presentation/theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#FFFFFF',
    primary: RENNTO_THEME.PRIMARY,
    card: '#FFFFFF',
    text: '#172521',
    border: '#E5E7EB',
  },
};

const PUBLIC_UNAUTHENTICATED_ROUTES = new Set<string>([
  'Splash',
  'Onboarding',
  'RoleSelection',
  'TenantAuth',
  'OwnerAuth',
  'OwnerRegistration',
  'OwnerRegistrationScreen',
  'Register',
  'Login',
  'TenantRegistration',
  'TenantVerification',
]);

const OWNER_AUTHENTICATED_ROUTES = new Set<string>([
  'OwnerDashboard',
  'OwnerHome',
  'OwnerProperties',
  'OwnerApplications',
  'OwnerOperations',
  'OwnerAdvanceBookingRequests',
  'OwnerVacateRequests',
  'OwnerExpenseHistory',
  'AddExpense',
  'OwnerExpense',
  'OwnerPaymentHistory',
  'OwnerEditProfile',
  'OwnerTenantDetails',
  'OwnerAnnouncement',
  'OwnerVisits',
  'Visits',
  'OwnerNotifications',
  'OwnerEditBuilding',
]);

export default function App() {
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const [bootState, setBootState] = useState<{
    isReady: boolean;
    initialRoute: InitialAppRoute;
    initialLanguage: string;
  }>({
    isReady: false,
    initialRoute: 'Splash',
    initialLanguage: DEFAULT_LANGUAGE_CODE,
  });

  useEffect(() => {
    let mounted = true;
    compactExistingAsyncStorage().catch(() => { });

    (async () => {
      let resolvedRoute: InitialAppRoute = 'Splash';
      let savedLanguage = DEFAULT_LANGUAGE_CODE;
      try {
        const [resolved, persistedLanguage] = await Promise.all([
          resolveInitialSession(),
          getSavedLanguage(),
        ]);
        resolvedRoute = resolved.initialRoute;
        savedLanguage = persistedLanguage;
      } catch {
        resolvedRoute = 'Splash';
      } finally {
        if (mounted) {
          setBootState({
            isReady: true,
            initialRoute: resolvedRoute,
            initialLanguage: savedLanguage,
          });
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!bootState.isReady || bootState.initialRoute === 'Splash') return;
    ExpoSplashScreen.hideAsync().catch(() => { });
  }, [bootState.isReady, bootState.initialRoute]);

  useEffect(() => {
    const unsubscribe = tokenStorage.onAuthExpired(async (expiredRole) => {
      if (!navigationRef.isReady()) return;

      const rootState = navigationRef.getRootState();
      const topRouteName = rootState?.routes?.[rootState.index ?? 0]?.name;
      const leafRouteName = navigationRef.getCurrentRoute()?.name;

      if (
        !topRouteName ||
        PUBLIC_UNAUTHENTICATED_ROUTES.has(topRouteName) ||
        (leafRouteName && PUBLIC_UNAUTHENTICATED_ROUTES.has(leafRouteName))
      ) {
        return;
      }

      const workspaceRole: 'OWNER' | 'TENANT' = OWNER_AUTHENTICATED_ROUTES.has(topRouteName)
        ? 'OWNER'
        : 'TENANT';

      if (expiredRole && expiredRole !== workspaceRole) {
        return;
      }

      const [access, refresh] = await Promise.all([
        tokenStorage.getAccessToken(workspaceRole),
        tokenStorage.getRefreshToken(workspaceRole),
      ]);
      if (!access && !refresh) {
        navigationRef.reset({
          index: 0,
          routes: [{ name: 'RoleSelection', params: { skipSplash: true } }],
        });
      }
    });
    return unsubscribe;
  }, [navigationRef]);

  if (!bootState.isReady) {
    return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
    <NetworkProvider>
      <LanguageProvider initialLanguage={bootState.initialLanguage}>
        <OwnerAccountProvider>
          <BookingProvider>
            <IssuesProvider>
              <BuildingProvider>
                <TenantRequestsProvider>
                  <SafeAreaProvider>
                    <StatusBar style="dark" />
                    <NavigationContainer
                  ref={navigationRef}
                  theme={navTheme}
                  onReady={() => {
                    if (bootState.initialRoute !== 'Splash') {
                      ExpoSplashScreen.hideAsync().catch(() => {});
                    }
                  }}
                >
                  <Stack.Navigator
                    initialRouteName={bootState.initialRoute}
                    screenOptions={{
                      headerShown: false,
                      animation: 'fade',
                      animationDuration: 240,
                    }}
                  >
                    <Stack.Screen name="Splash" component={SplashScreen} />
                    <Stack.Screen name="Onboarding" component={OnboardingCarouselScreen} />
                    <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
                    <Stack.Screen name="TenantAuth" component={TenantAuthScreen} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerAuth" component={OwnerAuthScreen} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerRegistration" component={RegisterScreen} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerRegistrationScreen" component={RegisterScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Register" component={RegisterScreen} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Login" component={OwnerLoginScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantHome" component={TenantTabNavigator} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantDashboard" component={TenantTabNavigator} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantRegistration" component={TenantRegisterScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantVerification" component={TenantVerificationScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantIssues" component={TenantServiceDeskScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Maintenance" component={TenantServiceDeskScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="ServiceDesk" component={TenantServiceDeskScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantServiceDesk" component={TenantServiceDeskScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantPayment" component={TenantPaymentScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantPayments" component={TenantPaymentScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="PaymentHistory" component={TenantPaymentHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantPaymentHistory" component={TenantPaymentHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantProfile" component={TenantProfileScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantEditProfile" component={TenantEditProfileScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Stay" component={TenantStayScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantStay" component={TenantStayScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="StayHistory" component={TenantStayHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantStayHistory" component={TenantStayHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Profile" component={TenantProfileScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantNotifications" component={TenantNotificationsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Notifications" component={TenantNotificationsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerNotifications" component={OwnerNotificationsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerEditBuilding" component={OwnerEditBuildingScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantRequestHistory" component={TenantRequestHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="RequestHistory" component={TenantRequestHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="TenantVisitHistory" component={TenantVisitHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="HostelDetails" component={HostelDetailsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Hostels" component={HostelsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Apartments" component={ApartmentsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Commercial" component={CommercialScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="ScheduleVisit" component={ScheduleVisitScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="SelectRoomBed" component={SelectRoomBedScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerDashboard" component={OwnerTabNavigator as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerHome" component={OwnerTabNavigator as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerProperties" component={OwnerPropertiesScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerApplications" component={OwnerApplicationsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerOperations" component={OwnerOperationsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerAdvanceBookingRequests" component={OwnerAdvanceBookingRequestsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerVacateRequests" component={OwnerVacateRequestsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerExpenseHistory" component={OwnerExpenseHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="AddExpense" component={OwnerExpenseScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerExpense" component={OwnerExpenseScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerPaymentHistory" component={OwnerPaymentHistoryScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerEditProfile" component={OwnerEditProfileScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerTenantDetails" component={OwnerTenantDetailsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerAnnouncement" component={OwnerAnnouncementScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="OwnerVisits" component={OwnerVisitsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="Visits" component={OwnerVisitsScreen as any} options={{ animation: 'fade', animationDuration: 240 }} />
                    <Stack.Screen name="SupportCenter" component={SupportCenterScreen as any} options={{ animation: 'fade', animationDuration: 200 }} />
                  </Stack.Navigator>
                </NavigationContainer>
                <OfflineBanner />
                <DemoOtpBanner />
              </SafeAreaProvider>
            </TenantRequestsProvider>
          </BuildingProvider>
        </IssuesProvider>
      </BookingProvider>
      </OwnerAccountProvider>
    </LanguageProvider>
    </NetworkProvider>
    </QueryClientProvider>
  );
}
