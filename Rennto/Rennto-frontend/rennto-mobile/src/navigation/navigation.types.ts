export type RootStackParamList = {
  Splash: undefined;
  Onboarding: { role?: 'tenant' | 'owner' } | undefined;
  RoleSelection: { skipSplash?: boolean } | undefined;
  TenantAuth: undefined;
  OwnerAuth: undefined;
  OwnerRegistration: { phone?: string } | undefined;
  Login: { role?: 'tenant' | 'owner' } | undefined;
  Register: { role?: 'tenant' | 'owner'; phone?: string } | undefined;
  TenantHome: { screen?: string } | undefined;
  TenantDashboard: { screen?: string } | undefined;
  TenantProperties: undefined;
  TenantBookings: undefined;
  TenantStay: undefined;
  Stay: undefined;
  StayHistory: undefined;
  TenantStayHistory: undefined;
  ServiceDesk: undefined;
  TenantServiceDesk: undefined;
  Maintenance: undefined;
  TenantPayments:
  | {
    propertyName?: string;
    rent?: number;
    amount?: number;
    paymentType?: 'Advance' | 'Full';
    requestId?: string;
    ownerName?: string;
    ownerPhone?: string;
    upiId?: string;
    roomInfo?: string;
    isMoveIn?: boolean;
  }
  | undefined;
  PaymentHistory: undefined;
  TenantPaymentHistory: undefined;
  TenantComplaints: undefined;
  HostelDetails: { property?: any } | undefined;
  Hostels: { property?: any } | undefined;
  Apartments: { property?: any } | undefined;
  Commercial: { property?: any } | undefined;
  ScheduleVisit: { property?: any } | undefined;
  SelectRoomBed: { property?: any; selectedSharing?: string; isAcSelected?: boolean } | undefined;
  OwnerHome: { screen?: string } | undefined;
  OwnerDashboard: { screen?: string } | undefined;
  OwnerProperties: undefined;
  OwnerApplications: undefined;
  OwnerOperations: undefined;
  Profile: undefined;
  TenantRegistration: undefined;
  TenantVerification: { phone?: string } | undefined;
  TenantIssues: undefined;
  TenantPayment:
  | {
    propertyName?: string;
    rent?: number;
    amount?: number;
    paymentType?: 'Advance' | 'Full';
    requestId?: string;
    ownerName?: string;
    ownerPhone?: string;
    upiId?: string;
    roomInfo?: string;
    isMoveIn?: boolean;
  }
  | undefined;
  TenantProfile: undefined;
  TenantEditProfile:
  | {
    userName?: string;
    userPhone?: string;
    emergencyContact?: string;
    gender?: string;
    permanentAddress?: string;
    occupation?: string;
    aadhaarNumber?: string;
  }
  | undefined;
  OwnerAdvanceBookingRequests: undefined;
  OwnerVacateRequests: undefined;
  OwnerExpenseHistory: undefined;
  OwnerExpense: { expense?: any; onRefresh?: () => void } | undefined;
  AddExpense: undefined;
  OwnerPaymentHistory: { phone?: string } | undefined;
  OwnerEditProfile: undefined;
  OwnerTenantDetails: undefined;
  OwnerAnnouncement: undefined;
  OwnerRegistrationScreen: { isAddingAccount?: boolean; initialStep?: number; phone?: string; name?: string } | undefined;
  VacateRequestDetailsScreen: { requestId?: any; request?: any } | undefined;
  TenantNotifications: undefined;
  Notifications: undefined;
  OwnerNotifications: undefined;
  OwnerEditBuilding: undefined;
  OwnerVisits: undefined;
  Visits: undefined;
  TenantRequestHistory: undefined;
  RequestHistory: undefined;
  TenantVisitHistory: undefined;
  SupportCenter: { userType?: 'tenant' | 'owner' } | undefined;
};

export type { TenantTabParamList, TenantHomeStackParamList } from '../app/tenant-mobile/navigation';
export type { OwnerTabParamList } from '../app/owner-mobile/navigation';
