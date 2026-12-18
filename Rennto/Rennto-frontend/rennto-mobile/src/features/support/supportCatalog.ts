import type {
  SupportCatalogCategory,
  SupportScreenPayload,
  SupportUserType,
} from '../../services/api/supportApi';

export const INITIAL_WELCOME_MESSAGE =
  'Hi! 👋 Welcome to Rennto Support.\n\nHow can I help you today?';

/**
 * Build a screen payload from backend-loaded catalog data when offline or before
 * a round-trip completes, avoiding hardcoded content duplication in the UI.
 */
export function buildScreenFromCatalog(params: {
  action: string;
  userType?: SupportUserType;
  categoryId?: string;
  questionId?: string;
  supportPhone?: string | null;
  catalog?: { tenant?: SupportCatalogCategory[]; owner?: SupportCatalogCategory[] } | null;
}): SupportScreenPayload {
  const { action, userType, categoryId, questionId, supportPhone, catalog } = params;

  if (action === 'init' || action === 'return_help_center' || !userType) {
    return {
      screen: 'user_type_selection',
      title: 'Rennto Support',
      message: INITIAL_WELCOME_MESSAGE,
      options: [
        { id: 'tenant', label: 'Tenant Support', icon: 'person', action: 'select_user_type' },
        { id: 'owner', label: 'Property Owner Support', icon: 'business', action: 'select_user_type' },
      ],
    };
  }

  const categories = (userType === 'owner' ? catalog?.owner : catalog?.tenant) || [];

  if (action === 'select_user_type' || action === 'back_to_categories' || !categoryId) {
    return {
      screen: 'category_selection',
      userType,
      title: userType === 'tenant' ? 'Tenant Support' : 'Property Owner Support',
      message:
        userType === 'tenant'
          ? 'Welcome! I can help you with your rental-related questions. Please select a category.'
          : 'Welcome! I can help you manage your property and owner account. Please select a category.',
      options: categories.map((cat) => ({
        id: cat.id,
        label: cat.title,
        icon: cat.icon,
        action: 'select_category',
      })),
      backOption: { id: 'back', label: 'Back', action: 'init' },
    };
  }

  const category = categories.find((c) => c.id === categoryId);
  if (!category) {
    return buildScreenFromCatalog({ action: 'select_user_type', userType, catalog });
  }

  if (action === 'select_category' || action === 'back_to_questions' || !questionId) {
    return {
      screen: 'question_selection',
      userType,
      categoryId: category.id,
      categoryLabel: category.title,
      title: category.title,
      message: `Here are common questions under ${category.title}. Please select one:`,
      options: category.questions.map((q) => ({
        id: q.id,
        label: q.title,
        action: 'select_question',
      })),
      backOption: { id: 'back_to_categories', label: 'Back to Categories', action: 'back_to_categories' },
    };
  }

  const question = category.questions.find((q) => q.id === questionId) || category.questions[0];
  if (!question) {
    return buildScreenFromCatalog({ action: 'select_category', userType, categoryId, catalog });
  }

  if (action === 'resolve_issue') {
    return {
      screen: 'resolved',
      userType,
      categoryId: category.id,
      questionId: question.id,
      title: 'Issue Resolved',
      message: "Great! 😊 We're happy we could help you.",
      options: [
        { id: 'return_help_center', label: 'Return to Help Center', action: 'return_help_center' },
        { id: 'end_support', label: 'End Support', action: 'end_support' },
      ],
    };
  }

  if (action === 'escalate_issue') {
    return {
      screen: 'contact_support',
      userType,
      categoryId: category.id,
      categoryLabel: category.title,
      questionId: question.id,
      question: question.title,
      title: 'Contact Rennto Support',
      message: 'No problem! Our support team is ready to assist you.',
      options: [
        { id: 'call_support', label: 'Call Support', icon: 'call', action: 'call_support' },
        { id: 'create_ticket', label: 'Submit Support Ticket', icon: 'document-text', action: 'create_ticket' },
        { id: 'back_to_previous', label: 'Back to Previous Options', action: 'select_question' },
      ],
    };
  }

  if (action === 'call_support') {
    const cleanPhone = supportPhone ? String(supportPhone).trim() : null;
    const phoneAvailable = Boolean(cleanPhone);
    return {
      screen: 'call_support',
      userType,
      categoryId: category.id,
      questionId: question.id,
      title: 'Call Support',
      message: phoneAvailable
        ? `You can connect directly with our support team.\n\nSupport Number: ${cleanPhone}`
        : 'Phone support is currently unavailable. Please submit a support ticket and our team will assist you.',
      supportPhone: cleanPhone,
      phoneAvailable,
      telUri: phoneAvailable ? `tel:${cleanPhone}` : null,
      options: [
        ...(phoneAvailable
          ? [{ id: 'dial_support', label: 'Call Now', icon: 'call', action: 'dial_phone', telUri: `tel:${cleanPhone}` }]
          : [{ id: 'create_ticket', label: 'Submit Support Ticket', icon: 'document-text', action: 'create_ticket' }]),
        { id: 'return_help_center', label: 'Back to Help Center', action: 'return_help_center' },
      ],
    };
  }

  if (action === 'create_ticket') {
    return {
      screen: 'ticket_form',
      userType,
      categoryId: category.id,
      categoryLabel: category.title,
      questionId: question.id,
      question: question.title,
      title: 'Submit Support Ticket',
      message: 'Please choose the option that best describes your issue to submit a support ticket.',
      applicableFields: question.applicableFields || [],
      subOptions: question.subOptions || [],
      isEmergency: Boolean(question.isEmergency),
    };
  }

  return {
    screen: 'solution',
    userType,
    categoryId: category.id,
    categoryLabel: category.title,
    questionId: question.id,
    question: question.title,
    answer: question.answer,
    message: question.answer,
    isEmergency: Boolean(question.isEmergency),
    emergencyNotice: question.isEmergency
      ? 'EMERGENCY SAFETY NOTICE: If you are in immediate physical danger or facing an urgent emergency, please call local emergency services immediately (Police: 100, Ambulance: 108, National Emergency: 112).'
      : null,
    options: [
      { id: 'resolved', label: 'Yes, my issue is resolved.', action: 'resolve_issue' },
      { id: 'not_resolved', label: 'No, I need more help.', action: 'escalate_issue' },
      { id: 'back_to_questions', label: 'Back to Questions', action: 'back_to_questions' },
    ],
  };
}

