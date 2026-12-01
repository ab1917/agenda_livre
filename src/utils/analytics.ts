/**
 * Analytics Consolidado - Meta Pixel + Google Ads
 * 
 * Este arquivo centraliza todos os eventos de tracking
 * para facilitar a implementação e manutenção
 */

import * as MetaPixel from './metaPixel';
import * as GoogleAds from './googleAds';

/**
 * Rastreia visualização de página em todas as plataformas
 */
export const trackPageView = (pagePath?: string): void => {
  MetaPixel.trackPageView();
  if (pagePath) {
    GoogleAds.trackPageView(pagePath);
  }
};

/**
 * Rastreia quando usuário inicia cadastro
 */
export const trackSignupStarted = (): void => {
  MetaPixel.trackSignupStarted();
  GoogleAds.trackCTAClick('Signup Started', 'Registration Form');
};

/**
 * Rastreia quando usuário completa cadastro
 */
export const trackSignupCompleted = (userId?: string): void => {
  MetaPixel.trackSignupCompleted(userId);
  GoogleAds.trackSignupConversion(userId);
};

/**
 * Rastreia visualização da página de planos
 */
export const trackViewPlans = (): void => {
  MetaPixel.trackViewPlans();
  GoogleAds.trackViewPlans();
};

/**
 * Rastreia quando usuário inicia teste gratuito
 */
export const trackStartTrial = (planName: string): void => {
  MetaPixel.trackStartTrial(planName);
  GoogleAds.trackTrialStartConversion(planName);
};

/**
 * Rastreia quando usuário inicia checkout
 */
export const trackInitiateCheckout = (planName: string, value: number): void => {
  MetaPixel.trackInitiateCheckout(planName, value);
  GoogleAds.trackBeginCheckout(planName, value);
};

/**
 * Rastreia quando usuário adiciona informações de pagamento
 */
export const trackAddPaymentInfo = (planName: string): void => {
  MetaPixel.trackAddPaymentInfo(planName);
  GoogleAds.trackCTAClick('Payment Info Added', 'Checkout');
};

/**
 * Rastreia quando usuário completa assinatura
 */
export const trackSubscribe = (
  planName: string,
  value: number,
  subscriptionId: string
): void => {
  MetaPixel.trackSubscribe(planName, value, subscriptionId);
  GoogleAds.trackSubscriptionConversion(planName, value, subscriptionId);
};

/**
 * Rastreia quando usuário completa uma compra
 */
export const trackPurchase = (
  productName: string,
  value: number,
  transactionId: string
): void => {
  MetaPixel.trackPurchase(productName, value, transactionId);
  GoogleAds.trackPurchaseConversion(productName, value, transactionId);
};

/**
 * Rastreia cliques em CTAs importantes
 */
export const trackCTAClick = (ctaName: string, ctaLocation: string): void => {
  GoogleAds.trackCTAClick(ctaName, ctaLocation);
};

/**
 * Eventos de engajamento específicos do produto
 */
export const trackEngagement = {
  /**
   * Cliente cria primeiro agendamento
   */
  firstAppointmentCreated: () => {
    MetaPixel.trackCustomBusinessEvent.firstAppointmentCreated();
    GoogleAds.trackGoogleAdsEvent('first_appointment', {
      event_category: 'engagement',
      event_label: 'First Appointment Created'
    });
  },

  /**
   * Cliente conecta WhatsApp
   */
  whatsappConnected: () => {
    MetaPixel.trackCustomBusinessEvent.whatsappConnected();
    GoogleAds.trackGoogleAdsEvent('whatsapp_connected', {
      event_category: 'integration',
      event_label: 'WhatsApp Connected'
    });
  },

  /**
   * Cliente envia primeiro lembrete
   */
  firstReminderSent: () => {
    MetaPixel.trackCustomBusinessEvent.firstReminderSent();
    GoogleAds.trackGoogleAdsEvent('first_reminder', {
      event_category: 'engagement',
      event_label: 'First Reminder Sent'
    });
  },

  /**
   * Cliente adiciona primeiro serviço
   */
  firstServiceAdded: () => {
    MetaPixel.trackCustomBusinessEvent.firstServiceAdded();
    GoogleAds.trackGoogleAdsEvent('first_service', {
      event_category: 'setup',
      event_label: 'First Service Added'
    });
  },

  /**
   * Cliente completa onboarding
   */
  onboardingCompleted: () => {
    MetaPixel.trackCustomBusinessEvent.onboardingCompleted();
    GoogleAds.trackGoogleAdsEvent('onboarding_complete', {
      event_category: 'setup',
      event_label: 'Onboarding Completed'
    });
  }
};

/**
 * Verifica se os pixels estão carregados
 */
export const checkTrackingStatus = (): {
  metaPixel: boolean;
  googleAds: boolean;
} => {
  return {
    metaPixel: MetaPixel.isMetaPixelLoaded(),
    googleAds: GoogleAds.isGoogleAdsLoaded()
  };
};

export default {
  trackPageView,
  trackSignupStarted,
  trackSignupCompleted,
  trackViewPlans,
  trackStartTrial,
  trackInitiateCheckout,
  trackAddPaymentInfo,
  trackSubscribe,
  trackPurchase,
  trackCTAClick,
  trackEngagement,
  checkTrackingStatus
};
