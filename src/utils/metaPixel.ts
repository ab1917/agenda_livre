/**
 * Meta Pixel (Facebook/Instagram) Tracking Utilities
 * 
 * Este arquivo contém funções para rastrear eventos de conversão
 * nas campanhas do Meta Ads (Facebook e Instagram)
 */

// Tipos de eventos suportados pelo Meta Pixel
export type MetaEventName = 
  | 'PageView'
  | 'Lead'
  | 'CompleteRegistration'
  | 'StartTrial'
  | 'Subscribe'
  | 'ViewContent'
  | 'InitiateCheckout'
  | 'AddPaymentInfo'
  | 'Purchase';

interface MetaEventData {
  content_name?: string;
  content_category?: string;
  value?: number;
  currency?: string;
  predicted_ltv?: number;
  subscription_id?: string;
  plan_name?: string;
  [key: string]: any;
}

/**
 * Verifica se o Meta Pixel está carregado
 */
export const isMetaPixelLoaded = (): boolean => {
  return typeof window !== 'undefined' && typeof (window as any).fbq === 'function';
};

/**
 * Rastreia um evento no Meta Pixel
 * 
 * @param eventName - Nome do evento (ex: 'Lead', 'CompleteRegistration')
 * @param data - Dados adicionais do evento
 */
export const trackMetaEvent = (eventName: MetaEventName, data?: MetaEventData): void => {
  if (!isMetaPixelLoaded()) {
    console.warn('Meta Pixel não está carregado');
    return;
  }

  try {
    (window as any).fbq('track', eventName, data);
    console.log(`Meta Pixel: Evento '${eventName}' rastreado`, data);
  } catch (error) {
    console.error('Erro ao rastrear evento no Meta Pixel:', error);
  }
};

/**
 * Rastreia um evento customizado no Meta Pixel
 * 
 * @param eventName - Nome do evento customizado
 * @param data - Dados do evento
 */
export const trackMetaCustomEvent = (eventName: string, data?: MetaEventData): void => {
  if (!isMetaPixelLoaded()) {
    console.warn('Meta Pixel não está carregado');
    return;
  }

  try {
    (window as any).fbq('trackCustom', eventName, data);
    console.log(`Meta Pixel: Evento customizado '${eventName}' rastreado`, data);
  } catch (error) {
    console.error('Erro ao rastrear evento customizado no Meta Pixel:', error);
  }
};

// Funções específicas para eventos comuns

/**
 * Rastreia visualização de página
 */
export const trackPageView = (): void => {
  trackMetaEvent('PageView');
};

/**
 * Rastreia quando usuário inicia cadastro
 */
export const trackSignupStarted = (): void => {
  trackMetaEvent('Lead', {
    content_name: 'Signup Started',
    content_category: 'Registration'
  });
};

/**
 * Rastreia quando usuário completa cadastro
 */
export const trackSignupCompleted = (userId?: string): void => {
  trackMetaEvent('CompleteRegistration', {
    content_name: 'Signup Completed',
    value: 0,
    currency: 'BRL',
    predicted_ltv: 600 // Lifetime Value estimado
  });
};

/**
 * Rastreia quando usuário visualiza página de planos
 */
export const trackViewPlans = (): void => {
  trackMetaEvent('ViewContent', {
    content_name: 'Plans Page',
    content_category: 'Pricing'
  });
};

/**
 * Rastreia quando usuário inicia teste gratuito
 */
export const trackStartTrial = (planName: string): void => {
  trackMetaEvent('StartTrial', {
    content_name: `Trial Started - ${planName}`,
    value: 0,
    currency: 'BRL',
    predicted_ltv: 600,
    plan_name: planName
  });
};

/**
 * Rastreia quando usuário inicia processo de checkout
 */
export const trackInitiateCheckout = (planName: string, value: number): void => {
  trackMetaEvent('InitiateCheckout', {
    content_name: `Checkout Started - ${planName}`,
    value: value,
    currency: 'BRL',
    plan_name: planName
  });
};

/**
 * Rastreia quando usuário adiciona informações de pagamento
 */
export const trackAddPaymentInfo = (planName: string): void => {
  trackMetaEvent('AddPaymentInfo', {
    content_name: `Payment Info Added - ${planName}`,
    plan_name: planName
  });
};

/**
 * Rastreia quando usuário completa assinatura paga
 */
export const trackSubscribe = (
  planName: string, 
  value: number, 
  subscriptionId: string
): void => {
  trackMetaEvent('Subscribe', {
    content_name: `Subscription - ${planName}`,
    value: value,
    currency: 'BRL',
    subscription_id: subscriptionId,
    plan_name: planName
  });
};

/**
 * Rastreia quando usuário completa uma compra (para pagamentos únicos)
 */
export const trackPurchase = (
  productName: string,
  value: number,
  transactionId: string
): void => {
  trackMetaEvent('Purchase', {
    content_name: productName,
    value: value,
    currency: 'BRL',
    transaction_id: transactionId
  });
};

/**
 * Rastreia eventos customizados específicos do negócio
 */
export const trackCustomBusinessEvent = {
  /**
   * Cliente cria primeiro agendamento
   */
  firstAppointmentCreated: () => {
    trackMetaCustomEvent('FirstAppointmentCreated', {
      content_name: 'First Appointment',
      content_category: 'Engagement'
    });
  },

  /**
   * Cliente conecta WhatsApp
   */
  whatsappConnected: () => {
    trackMetaCustomEvent('WhatsAppConnected', {
      content_name: 'WhatsApp Integration',
      content_category: 'Integration'
    });
  },

  /**
   * Cliente envia primeiro lembrete
   */
  firstReminderSent: () => {
    trackMetaCustomEvent('FirstReminderSent', {
      content_name: 'First Reminder',
      content_category: 'Engagement'
    });
  },

  /**
   * Cliente adiciona primeiro serviço
   */
  firstServiceAdded: () => {
    trackMetaCustomEvent('FirstServiceAdded', {
      content_name: 'First Service',
      content_category: 'Setup'
    });
  },

  /**
   * Cliente completa onboarding
   */
  onboardingCompleted: () => {
    trackMetaCustomEvent('OnboardingCompleted', {
      content_name: 'Onboarding Complete',
      content_category: 'Setup'
    });
  }
};

export default {
  trackMetaEvent,
  trackMetaCustomEvent,
  trackPageView,
  trackSignupStarted,
  trackSignupCompleted,
  trackViewPlans,
  trackStartTrial,
  trackInitiateCheckout,
  trackAddPaymentInfo,
  trackSubscribe,
  trackPurchase,
  trackCustomBusinessEvent,
  isMetaPixelLoaded
};
