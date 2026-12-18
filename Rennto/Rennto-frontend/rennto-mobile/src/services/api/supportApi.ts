import { apiClient } from './apiClient';

export type SupportUserType = 'tenant' | 'owner';

export interface SupportOption {
  id: string;
  label: string;
  description?: string;
  icon?: string;
  action: string;
  telUri?: string;
  tel_uri?: string;
}

export interface SupportSubOption {
  id: string;
  label: string;
}

export interface SupportCatalogQuestion {
  id: string;
  userType: SupportUserType;
  categoryId: string;
  title: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
  isEmergency?: boolean;
  applicableFields?: string[];
  subOptions?: SupportSubOption[];
}

export interface SupportCatalogCategory {
  id: string;
  userType: SupportUserType;
  title: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
  questions: SupportCatalogQuestion[];
}

export interface SupportScreenPayload {
  screen:
  | 'user_type_selection'
  | 'category_selection'
  | 'question_selection'
  | 'solution'
  | 'resolved'
  | 'contact_support'
  | 'call_support'
  | 'ticket_form'
  | 'ticket_submitted';
  userType?: SupportUserType;
  user_type?: SupportUserType;
  categoryId?: string;
  category_id?: string;
  categoryLabel?: string;
  category_label?: string;
  questionId?: string;
  question_id?: string;
  question?: string;
  answer?: string;
  message?: string;
  helpfulPrompt?: string;
  helpful_prompt?: string;
  title?: string;
  description?: string;
  supportPhone?: string | null;
  support_phone?: string | null;
  phoneAvailable?: boolean;
  phone_available?: boolean;
  telUri?: string | null;
  tel_uri?: string | null;
  isEmergency?: boolean;
  is_emergency?: boolean;
  emergencyNotice?: string | null;
  emergency_notice?: string | null;
  applicableFields?: string[];
  applicable_fields?: string[];
  subOptions?: SupportSubOption[];
  sub_options?: SupportSubOption[];
  options?: SupportOption[];
  backOption?: SupportOption;
  back_option?: SupportOption;
}

export interface SupportConfigResponse {
  supportPhone: string | null;
  phoneAvailable: boolean;
  telUri: string | null;
  initialScreen: SupportScreenPayload;
}

export interface SupportContextItem {
  id: string;
  label: string;
}

export interface SupportUserContext {
  authenticated: boolean;
  userType?: SupportUserType;
  userId: string;
  contactName: string;
  contactPhone: string;
  properties: SupportContextItem[];
  bookings: SupportContextItem[];
  transactions: SupportContextItem[];
}

export interface CreateSupportTicketPayload {
  userType: SupportUserType;
  userId?: string;
  categoryId: string;
  issueId: string;
  propertyId?: string;
  bookingId?: string;
  transactionReference?: string;
  contactName?: string;
  contactPhone?: string;
  issueOptionId?: string;
  issueDescription?: string;
}

export interface SupportTicketRecord {
  id: string;
  ticketReference: string;
  userType: SupportUserType;
  userIdRef: string;
  categoryId: string;
  categoryLabel: string;
  issueId: string;
  issueLabel: string;
  propertyId?: string;
  bookingId?: string;
  transactionReference?: string;
  contactName?: string;
  contactPhone?: string;
  issueOptionId?: string;
  issueDescription?: string;
  status: string;
  priority: string;
  createdAt: string;
}

export const supportApi = {
  getConfig: async (userType?: SupportUserType) => {
    return apiClient.get<{ success: boolean; data: SupportConfigResponse }>('/support/config/', {
      params: userType ? { userType } : undefined,
    });
  },

  getCatalog: async (userType?: SupportUserType) => {
    return apiClient.get<{
      success: boolean;
      data: { tenant?: SupportCatalogCategory[]; owner?: SupportCatalogCategory[] };
    }>('/support/catalog/', {
      params: userType ? { userType } : undefined,
    });
  },

  navigate: async (params: {
    action: string;
    userType?: SupportUserType;
    categoryId?: string;
    questionId?: string;
  }) => {
    return apiClient.post<{ success: boolean; data: SupportScreenPayload }>('/support/navigate/', params);
  },

  getContext: async (userType?: SupportUserType) => {
    return apiClient.get<{ success: boolean; data: SupportUserContext }>('/support/context/', {
      params: userType ? { userType } : undefined,
    });
  },

  getMyTickets: async () => {
    return apiClient.get<{ success: boolean; data: SupportTicketRecord[] }>('/support/tickets/');
  },

  createTicket: async (payload: CreateSupportTicketPayload) => {
    return apiClient.post<{ success: boolean; data: SupportTicketRecord }>('/support/tickets/', payload);
  },
};

