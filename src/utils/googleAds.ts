/**
 * Google Ads Conversion Tracking Utilities
 * 
 * Este arquivo contém funções para rastrear conversões
 * nas campanhas do Google Ads
 */

interface GoogleAdsConversionData {
  send_to?: string;
  value?: number;
  currency?: string;
  transaction_id?: string;
  [key: string]: any;
}

/**
 * Verifica se o Google Ads (gtag) está carregado
 */
export const isGoogleAdsLoaded = (): boolean => {
  return typeof window !== 'undefined' && typeof (window as any).gtag === 'function';
};

/**
 * Envia um evento de conversão para o Google Ads
 * 
 * @param conversionLabel - Label da conversão (ex: 'AW-123456789/AbC-DEFG_hijKLMN')
 * @param data - Dados adicionais da conversão
 */
export const trackGoogleAdsConversion = (
  conversionLabel: string,
  data?: GoogleAdsConversionData
): void => {
  if (!isGoogleAdsLoaded()) {
    console.warn('Google Ads (gtag) não está carregado');
    return;
  }

  try {
    (window as any).gtag('event', 'conversion', {
      send_to: conversionLabel,
      ...data
    });
    console.log(`Google Ads: Conversão '${conversionLabel}' rastreada`, data);
  } catch (error) {
    console.error('Erro ao rastrear conversão no Google Ads:', error);
  }
};

/**
 * Envia um evento customizado para o Google Ads
 * 
 * @param eventName - Nome do evento
 * @param data - Dados do evento
 */
export const trackGoogleAdsEvent = (
  eventName: string,
  data?: Record<string, any>
): void => {
  if (!isGoogleAdsLoaded()) {
    console.warn('Google Ads (gtag) não está carregado');
    return;
  }

  try {
    (window as any).gtag('event', eventName, data);
    console.log(`Google Ads: Evento '${eventName}' rastreado`, data);
  } catch (error) {
    console.error('Erro ao rastrear evento no Google Ads:', error);
  }
};

// Configuração dos labels de conversão
// IMPORTANTE: Substituir pelos labels reais após criar as conversões no Google Ads
const CONVERSION_LABELS = {
  SIGNUP: 'AW-XXXXXXXXX/SIGNUP_LABEL', // Substituir após criar conversão
  TRIAL_START: 'AW-XXXXXXXXX/TRIAL_LABEL',
  SUBSCRIPTION: 'AW-XXXXXXXXX/SUBSCRIPTION_LABEL',
  PURCHASE: 'AW-XXXXXXXXX/PURCHASE_LABEL'
};

/**
 * Rastreia cadastro completo
 */
export const trackSignupConversion = (userId?: string): void => {
  trackGoogleAdsConversion(CONVERSION_LABELS.SIGNUP, {
    value: 0,
    currency: 'BRL'
  });
};

/**
 * Rastreia início de teste gratuito
 */
export const trackTrialStartConversion = (planName: string): void => {
  trackGoogleAdsConversion(CONVERSION_LABELS.TRIAL_START, {
    value: 0,
    currency: 'BRL'
  });
};

/**
 * Rastreia assinatura paga
 */
export const trackSubscriptionConversion = (
  planName: string,
  value: number,
  subscriptionId: string
): void => {
  trackGoogleAdsConversion(CONVERSION_LABELS.SUBSCRIPTION, {
    value: value,
    currency: 'BRL',
    transaction_id: subscriptionId
  });
};

/**
 * Rastreia compra (para pagamentos únicos)
 */
export const trackPurchaseConversion = (
  productName: string,
  value: number,
  transactionId: string
): void => {
  trackGoogleAdsConversion(CONVERSION_LABELS.PURCHASE, {
    value: value,
    currency: 'BRL',
    transaction_id: transactionId
  });
};

/**
 * Rastreia visualização de página (para remarketing)
 */
export const trackPageView = (pagePath: string): void => {
  trackGoogleAdsEvent('page_view', {
    page_path: pagePath
  });
};

/**
 * Rastreia clique em botão CTA
 */
export const trackCTAClick = (ctaName: string, ctaLocation: string): void => {
  trackGoogleAdsEvent('cta_click', {
    cta_name: ctaName,
    cta_location: ctaLocation
  });
};

/**
 * Rastreia visualização de planos
 */
export const trackViewPlans = (): void => {
  trackGoogleAdsEvent('view_plans', {
    event_category: 'engagement',
    event_label: 'Plans Page Viewed'
  });
};

/**
 * Rastreia início de checkout
 */
export const trackBeginCheckout = (planName: string, value: number): void => {
  trackGoogleAdsEvent('begin_checkout', {
    value: value,
    currency: 'BRL',
    items: [{
      item_name: planName,
      item_category: 'Subscription'
    }]
  });
};

export default {
  trackGoogleAdsConversion,
  trackGoogleAdsEvent,
  trackSignupConversion,
  trackTrialStartConversion,
  trackSubscriptionConversion,
  trackPurchaseConversion,
  trackPageView,
  trackCTAClick,
  trackViewPlans,
  trackBeginCheckout,
  isGoogleAdsLoaded
};
