/**
 * Configuração do Stripe para integração de pagamentos
 */

// Definição dos tipos de intervalo de plano
export type PlanInterval = 'month' | 'year';

export type Plan = {
  id: string;
  name: string;
  price: number;
  yearlyPrice: number;
  features: string[];
  stripePriceId: string | null;
  stripeYearlyPriceId: string | null;
  interval: PlanInterval;
};

export interface PlanLimits {
  plan_code?: PlanId;
  plan_name?: string;
  appointments_limit: number;
  appointments_used: number;
  appointments_remaining: number;
  clients_limit?: number;
  services_limit?: number;
  whatsapp_messages_limit: number;
  whatsapp_messages_used: number;
  whatsapp_messages_remaining: number;
  professionals_limit?: number;
  current_period_start?: string;
  current_period_end: string;
  days_remaining: number;
  // NOVO: Dados brutos da tabela plan_limits para processamento avançado
  raw_plan_limits?: {
    id: string;
    plan_id: string;
    user_id: string;
    appointments_limit: number;
    appointments_used: number;
    clients_limit: number;
    services_limit: number;
    whatsapp_messages_limit: number;
    whatsapp_messages_used: number;
    current_period_start: string;
    current_period_end: string;
    created_at: string;
    updated_at: string;
  } | null;
}

export interface Subscription {
  id: string;
  plan_id: string;
  plan_code: PlanId;
  plan_name: string;
  price: number;
  status: 'active' | 'canceled' | 'incomplete' | 'incomplete_expired' | 'past_due' | 'trialing' | 'unpaid';
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

// Configuração dos planos
export const STRIPE_CONFIG = {
  publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '',
  apiUrl: '/api/stripe',
  plans: {
    FREE: {
      id: 'FREE',
      name: 'Gratuito',
      price: 0,
      yearlyPrice: 0,
      features: [
        'Até 10 agendamentos por mês',
        'Até 3 serviços',
        'Agenda online básica',
        'Link de agendamento',
        'WhatsApp - Confirmações',
        'Suporte por email'
      ],
      stripePriceId: null,
      stripeYearlyPriceId: null,
      interval: 'month' as PlanInterval
    },
    START: {
      id: 'START',
      name: 'Start',
      price: 24.90,
      yearlyPrice: 249.00,
      features: [
        'Até 100 agendamentos por mês',
        'Até 10 serviços',
        'Agenda online completa',
        'Link de agendamento personalizado',
        'WhatsApp - Confirmações e lembretes',
        'Relatórios básicos',
        'Suporte por email e chat'
      ],
      stripePriceId: 'price_1T4TV2CWcuhXEHWjksbUMFMy',
      stripeYearlyPriceId: 'price_1T4TV7CWcuhXEHWjwDtBne5G',
      interval: 'month' as PlanInterval
    },
    PRO: {
      id: 'PRO',
      name: 'Pro',
      price: 79.90,
      yearlyPrice: 799.00,
      features: [
        'Até 400 agendamentos por mês',
        'Até 100 serviços',
        'Agenda online avançada',
        'WhatsApp - Automação completa + FAQ',
        'Reagendamentos automáticos',
        'Relatórios avançados',
        'Exportação de dados',
        'Suporte prioritário'
      ],
      stripePriceId: 'price_1T4TVKCWcuhXEHWj1acARIf8',
      stripeYearlyPriceId: 'price_1T4TVSCWcuhXEHWjFPCX6ug1',
      interval: 'month' as PlanInterval
    },
    SUPER_PLUS: {
      id: 'SUPER_PLUS',
      name: 'Super Plus',
      price: 159.90,
      yearlyPrice: 1599.00,
      features: [
        'Agendamentos ilimitados',
        'Serviços ilimitados',
        'Todas as funcionalidades Pro',
        'Onboarding personalizado',
        'Suporte premium 24/7',
        'Integrações personalizadas',
        'Relatórios customizados'
      ],
      stripePriceId: 'price_1T4TVgCWcuhXEHWjhOulUCZd',
      stripeYearlyPriceId: 'price_1T4TVmCWcuhXEHWjAMS9bFKe',
      interval: 'month' as PlanInterval
    }
  },
  paymentLinks: {
    START: import.meta.env.VITE_STRIPE_PAYMENT_LINK_START || '',
    PRO: import.meta.env.VITE_STRIPE_PAYMENT_LINK_PRO || '',
    SUPER_PLUS: import.meta.env.VITE_STRIPE_PAYMENT_LINK_SUPER_PLUS || ''
  },
  
  /**
   * URLs de redirecionamento após pagamento
   */
  redirectUrls: {
    success: '/app/subscription/success',
    cancel: '/app/subscription/cancel',
  },
};

// Tipos derivados da configuração
export type PlanId = keyof typeof STRIPE_CONFIG.plans;

/**
 * Verifica se o plano é pago
 */
export const isPaidPlan = (planId: PlanId): boolean => {
  return planId !== 'FREE';
};

/**
 * Obtém o plano pelo ID
 */
export const getPlanById = (planId: PlanId): Plan => {
  const plan = STRIPE_CONFIG.plans[planId];
  if (!plan) {
    console.warn(`Plano não encontrado: ${planId}, usando FREE como fallback`);
    return STRIPE_CONFIG.plans.FREE as Plan;
  }
  return plan as Plan;
};

/**
 * Formata o preço para exibição
 */
export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(price);
};
