import React, { createContext, useContext, useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { supabase } from '@/integrations/supabase/singletonClient';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from './AuthContext';
import { STRIPE_CONFIG, PlanId, Subscription, Plan, PlanLimits } from '@/config/stripe';

// Inicializa o Stripe com tratamento de erros melhorado
let stripePromise: Promise<any> | null = null;

const initializeStripe = () => {
  if (!stripePromise) {
    try {
      const publishableKey = STRIPE_CONFIG.publishableKey;
      console.log('🔧 Inicializando Stripe...');
      console.log('📋 Chave disponível:', publishableKey ? 'Sim' : 'Não');
      console.log('📋 Formato da chave:', publishableKey ? (publishableKey.startsWith('pk_') ? 'Válido' : 'Inválido') : 'N/A');
      
      if (!publishableKey) {
        console.error('❌ Chave pública do Stripe não encontrada');
        console.error('❌ Verifique se VITE_STRIPE_PUBLISHABLE_KEY está configurada no .env');
        throw new Error('Chave pública do Stripe não configurada');
      }
      
      if (!publishableKey.startsWith('pk_')) {
        console.error('❌ Formato de chave inválido:', publishableKey);
        throw new Error('Chave pública do Stripe tem formato inválido');
      }
      
      console.log('✅ Carregando Stripe.js...');
      stripePromise = loadStripe(publishableKey);
      console.log('✅ Stripe.js carregado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao carregar Stripe.js:', error);
      stripePromise = null;
    }
  }
  return stripePromise;
};

interface SubscriptionContextType {
  currentPlan: PlanId;
  subscription: Subscription | null;
  planLimits: PlanLimits | null;
  isLoading: boolean;
  error: string | null;
  createCheckoutSession: (planId: PlanId, isYearly?: boolean) => Promise<void>;
  cancelSubscription: () => Promise<void>;
  resumeSubscription: () => Promise<void>;
  fetchSubscription: () => Promise<void>;
  isPlanActive: (planId: PlanId) => boolean;
  isSubscriptionActive: () => boolean;
  getAvailablePlans: () => Plan[];
  canCreateAppointment: () => boolean;
  canSendWhatsAppMessage: (count?: number) => boolean;
  getRemainingAppointments: () => number;
  getRemainingWhatsAppMessages: () => number;
  getDaysUntilRenewal: () => number;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

// Função para calcular dias restantes no período
const calculateDaysRemaining = (periodEnd: string): number => {
  const endDate = new Date(periodEnd);
  const today = new Date();
  const diffTime = endDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
};

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentPlan, setCurrentPlan] = useState<PlanId>(() => {
    // Inicializar com plano salvo no localStorage para evitar flash de FREE
    const saved = localStorage.getItem('currentPlan') as PlanId | null;
    const validPlanIds: PlanId[] = ['FREE', 'START', 'PRO', 'SUPER_PLUS'];
    return (saved && validPlanIds.includes(saved)) ? saved : 'FREE';
  });
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [planLimits, setPlanLimits] = useState<PlanLimits | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Persistir plano no localStorage quando mudar
  const setCurrentPlanPersisted = (plan: PlanId | ((prev: PlanId) => PlanId)) => {
    setCurrentPlan(prev => {
      const next = typeof plan === 'function' ? plan(prev) : plan;
      localStorage.setItem('currentPlan', next);
      return next;
    });
  };

  // Carregar assinatura do usuário
  useEffect(() => {
    if (user) {
      fetchSubscription();
    } else {
      setCurrentPlanPersisted('FREE');
      localStorage.removeItem('currentPlan');
      setSubscription(null);
      setIsLoading(false);
    }
  }, [user]);

  // Buscar assinatura atual do usuário
  const fetchSubscription = async () => {
    if (!user) return;

    setIsLoading(true);
    setError(null);

    try {
      // Buscar assinatura mais recente (independente do status)
      // Uma assinatura cancelada ainda pode estar dentro do período pago
      const { data: subscriptionDataArray, error: subscriptionError } = await supabase
        .from('subscriptions')
        .select(`
          id,
          plan_id,
          stripe_subscription_id,
          stripe_customer_id,
          status,
          current_period_end,
          cancel_at_period_end,
          plans(code, name, price)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);
      
      if (subscriptionError && subscriptionError.code !== 'PGRST116') throw subscriptionError;

      const subscriptionData = subscriptionDataArray?.[0];
      
      // Verificar se a assinatura está ativa OU ainda dentro do período pago (mesmo cancelada)
      const isWithinPaidPeriod = subscriptionData?.current_period_end 
        ? new Date(subscriptionData.current_period_end) > new Date()
        : false;
      
      const isEffectivelyActive = subscriptionData && 
        (subscriptionData.status === 'active' || 
         (subscriptionData.status === 'canceled' && isWithinPaidPeriod));
      
      if (isEffectivelyActive) {
        const planData = subscriptionData.plans as { code: PlanId; name: string; price: number } | null;
        
        // Normalizar o código do plano para maiúsculo para garantir compatibilidade
        const normalizedCode = (planData?.code as string)?.toUpperCase() as PlanId;
        const validPlanIds: PlanId[] = ['FREE', 'START', 'PRO', 'SUPER_PLUS'];
        const resolvedPlanCode = validPlanIds.includes(normalizedCode) ? normalizedCode : 'FREE';
        
        // Se planData for null (join falhou), tentar buscar o plano diretamente
        let finalPlanCode = resolvedPlanCode;
        let finalPlanName = planData?.name || '';
        let finalPlanPrice = planData?.price || 0;
        
        if (!planData || !planData.code) {
          console.warn('⚠️ Join com plans retornou null, buscando plano diretamente...');
          const { data: planDirect } = await supabase
            .from('plans')
            .select('code, name, price')
            .eq('id', subscriptionData.plan_id)
            .single();
          if (planDirect) {
            const directCode = (planDirect.code as string)?.toUpperCase() as PlanId;
            finalPlanCode = validPlanIds.includes(directCode) ? directCode : 'FREE';
            finalPlanName = planDirect.name;
            finalPlanPrice = planDirect.price;
            console.log('✅ Plano encontrado diretamente:', finalPlanCode);
          }
        }
        
        setSubscription({
          id: subscriptionData.id,
          plan_id: subscriptionData.plan_id,
          plan_code: finalPlanCode,
          plan_name: finalPlanName,
          price: finalPlanPrice,
          status: subscriptionData.status,
          current_period_end: subscriptionData.current_period_end || null,
          cancel_at_period_end: subscriptionData.cancel_at_period_end,
        });
        
        setCurrentPlanPersisted(finalPlanCode);
        
        // Buscar os limites do plano usando função unificada
        let limitsData, limitsError;
        
        try {
          const result = await supabase.rpc('get_unified_dashboard_metrics', { p_user_id: user.id });
          
          if (result.data) {
            // Converter dados unificados para formato esperado pelo contexto
            limitsData = {
              appointments_used: result.data.usage?.appointments?.used || 0,
              appointments_limit: result.data.usage?.appointments?.limit || 0,
              whatsapp_messages_used: result.data.usage?.whatsapp?.used || 0,
              whatsapp_messages_limit: result.data.usage?.whatsapp?.limit || 0,
              clients_limit: result.data.usage?.clients?.limit || 0,
              services_limit: result.data.usage?.services?.limit || 0,
              current_period_start: result.data.billing_cycle?.start,
              current_period_end: result.data.billing_cycle?.end,
              plan_name: result.data.subscription?.plan_name,
              user_id: user.id
            };
          }
          limitsError = result.error;
        } catch (unifiedError) {
          console.log('Função unificada não disponível, buscando dados diretamente da tabela...');
          limitsError = unifiedError;
        }

        // CORREÇÃO: Buscar também dados brutos da tabela plan_limits
        const { data: rawPlanLimits, error: rawLimitsError } = await supabase
          .from('plan_limits')
          .select('*')
          .eq('user_id', user.id)
          .eq('plan_id', subscriptionData.plan_id)
          .order('updated_at', { ascending: false })
          .limit(1);
          
        if (!limitsError && limitsData) {
          // Calcular campos derivados que estão faltando
          const processedLimits: PlanLimits = {
            ...limitsData,
            appointments_remaining: Math.max(0, limitsData.appointments_limit - (limitsData.appointments_used || 0)),
            whatsapp_messages_remaining: Math.max(0, limitsData.whatsapp_messages_limit - (limitsData.whatsapp_messages_used || 0)),
            days_remaining: calculateDaysRemaining(limitsData.current_period_end),
            // ADICIONAR: Dados brutos da tabela plan_limits para processamento avançado
            raw_plan_limits: rawPlanLimits?.[0] || null
          };
          setPlanLimits(processedLimits);
        } else {
          console.error('Erro ao buscar limites do plano:', limitsError);
          // FALLBACK: Se RPC falhar, usar dados brutos da tabela plan_limits
          if (!rawLimitsError && rawPlanLimits?.[0]) {
            const rawLimits = rawPlanLimits[0];
            const fallbackLimits: PlanLimits = {
              appointments_limit: rawLimits.appointments_limit || 0,
              appointments_used: rawLimits.appointments_used || 0,
              appointments_remaining: Math.max(0, (rawLimits.appointments_limit || 0) - (rawLimits.appointments_used || 0)),
              whatsapp_messages_limit: rawLimits.whatsapp_messages_limit || 0,
              whatsapp_messages_used: rawLimits.whatsapp_messages_used || 0,
              whatsapp_messages_remaining: Math.max(0, (rawLimits.whatsapp_messages_limit || 0) - (rawLimits.whatsapp_messages_used || 0)),
              current_period_end: rawLimits.current_period_end,
              days_remaining: calculateDaysRemaining(rawLimits.current_period_end),
              raw_plan_limits: rawLimits
            };
            setPlanLimits(fallbackLimits);
            console.log('✅ Usando dados brutos da tabela plan_limits como fallback');
          } else {
            setPlanLimits(null);
          }
        }
      } else {
        // Sem subscription válida — tentar pegar plano da tabela plan_limits mais recente
        console.warn('⚠️ Nenhuma subscription ativa encontrada, verificando plan_limits...');
        
        const { data: latestPlanLimits } = await supabase
          .from('plan_limits')
          .select('*, plans(code, name, price)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
        
        if (latestPlanLimits) {
          const planData = latestPlanLimits.plans as { code: PlanId; name: string; price: number } | null;
          const validPlanIds: PlanId[] = ['FREE', 'START', 'PRO', 'SUPER_PLUS'];
          const planCode = (planData?.code as string)?.toUpperCase() as PlanId;
          const fallbackPlan = validPlanIds.includes(planCode) ? planCode : 'FREE';
          
          console.log('📋 Usando plan_limits como fallback:', fallbackPlan);
          setCurrentPlanPersisted(fallbackPlan);
          
          // Montar subscription a partir do plan_limits
          setSubscription({
            id: latestPlanLimits.id,
            plan_id: latestPlanLimits.plan_id,
            plan_code: fallbackPlan,
            plan_name: planData?.name || fallbackPlan,
            price: planData?.price || 0,
            status: 'canceled',
            current_period_end: latestPlanLimits.current_period_end || null,
            cancel_at_period_end: true,
          });
          
          setPlanLimits({
            appointments_limit: latestPlanLimits.appointments_limit || 0,
            appointments_used: latestPlanLimits.appointments_used || 0,
            appointments_remaining: Math.max(0, (latestPlanLimits.appointments_limit || 0) - (latestPlanLimits.appointments_used || 0)),
            whatsapp_messages_limit: latestPlanLimits.whatsapp_messages_limit || 0,
            whatsapp_messages_used: latestPlanLimits.whatsapp_messages_used || 0,
            whatsapp_messages_remaining: Math.max(0, (latestPlanLimits.whatsapp_messages_limit || 0) - (latestPlanLimits.whatsapp_messages_used || 0)),
            current_period_end: latestPlanLimits.current_period_end,
            days_remaining: calculateDaysRemaining(latestPlanLimits.current_period_end),
            raw_plan_limits: latestPlanLimits
          });
        } else {
          // Último fallback: professionals.plan
          const { data: profData } = await supabase
            .from('professionals')
            .select('plan')
            .eq('user_id', user.id)
            .eq('role', 'admin')
            .single();
          
          if (profData?.plan) {
            const profPlanCode = profData.plan.toUpperCase() as PlanId;
            const validPlanIds: PlanId[] = ['FREE', 'START', 'PRO', 'SUPER_PLUS'];
            const fallbackPlan = validPlanIds.includes(profPlanCode) ? profPlanCode : 'FREE';
            console.log('📋 Usando plano do professionals como fallback:', fallbackPlan);
            setCurrentPlanPersisted(fallbackPlan);
          } else {
            setCurrentPlanPersisted('FREE');
          }
          setSubscription(null);
          setPlanLimits(null);
        }
      }
    } catch (err: any) {
      console.error('Erro ao buscar assinatura:', err);
      setError('Não foi possível carregar os dados da assinatura.');
      // Não resetar currentPlan se já foi definido — evita perder o plano por erro no RPC de limites
      setCurrentPlanPersisted(prev => prev !== 'FREE' ? prev : 'FREE');
      // Só limpar subscription se realmente não temos dados
      setSubscription(prev => prev);
      setPlanLimits(prev => prev);
    } finally {
      setIsLoading(false);
    }
  };

  // Criar sessão de checkout do Stripe via Edge Function (server-side)
  const createCheckoutSession = async (planId: PlanId, isYearly: boolean = false) => {
    if (!user) {
      toast({
        title: "Erro",
        description: "Você precisa estar logado para assinar um plano.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const plan = STRIPE_CONFIG.plans[planId];
      const priceId = isYearly ? plan.stripeYearlyPriceId : plan.stripePriceId;

      if (!priceId) {
        throw new Error(`Este plano não está disponível para compra ${isYearly ? 'anual' : 'mensal'}.`);
      }

      console.log('Criando sessão de checkout via Edge Function...', { planId, priceId, isYearly });

      // Usar a Edge Function server-side para criar a sessão (evita restrições client-only)
      const { data: { session: authSession } } = await supabase.auth.getSession();

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-with-referral`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authSession?.access_token}`,
          },
          body: JSON.stringify({
            priceId,
            userId: user.id,
            userEmail: user.email,
            isYearly,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Erro ao criar sessão de checkout.');
      }

      if (!data.url) {
        throw new Error('URL de checkout não retornada pelo servidor.');
      }

      console.log('Redirecionando para checkout Stripe...');
      window.location.href = data.url;

    } catch (err: any) {
      console.error('Erro ao criar sessão de checkout:', err);
      setError('Não foi possível iniciar o processo de pagamento.');
      toast({
        title: "Erro",
        description: err.message || 'Não foi possível iniciar o processo de pagamento.',
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Cancelar assinatura
  const cancelSubscription = async () => {
    if (!user || !subscription) {
      toast({
        title: "Erro",
        description: "Não há assinatura ativa para cancelar.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Obter o token de autenticação
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        throw new Error('Sessão de autenticação inválida.');
      }

      // Chamar a Edge Function para cancelar a assinatura
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cancel-subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ subscriptionId: subscription.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao cancelar assinatura');
      }

      // Atualizar o estado local
      setSubscription({
        ...subscription,
        cancel_at_period_end: true,
      });

      toast({
        title: "Assinatura cancelada",
        description: "Sua assinatura será cancelada no final do período atual.",
      });

      // Atualizar os dados da assinatura
      await fetchSubscription();
    } catch (err: any) {
      console.error('Erro ao cancelar assinatura:', err);
      setError('Não foi possível cancelar a assinatura.');
      toast({
        title: "Erro",
        description: err.message || 'Não foi possível cancelar a assinatura.',
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Retomar assinatura cancelada
  const resumeSubscription = async () => {
    if (!user || !subscription) {
      toast({
        title: "Erro",
        description: "Não há assinatura para retomar.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Obter o token de autenticação
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        throw new Error('Sessão de autenticação inválida.');
      }

      // Chamar a Edge Function para retomar a assinatura
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/resume-subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ subscriptionId: subscription.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao retomar assinatura');
      }

      // Atualizar o estado local
      setSubscription({
        ...subscription,
        cancel_at_period_end: false,
      });

      toast({
        title: "Assinatura retomada",
        description: "Sua assinatura foi retomada com sucesso.",
      });

      // Atualizar os dados da assinatura
      await fetchSubscription();
    } catch (err: any) {
      console.error('Erro ao retomar assinatura:', err);
      setError('Não foi possível retomar a assinatura.');
      toast({
        title: "Erro",
        description: err.message || 'Não foi possível retomar a assinatura.',
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Verificar se um plano específico está ativo
  const isPlanActive = (planId: PlanId): boolean => {
    if (!subscription) return planId === 'FREE';
    
    return (
      subscription.status === 'active' && 
      subscription.plan_code === planId
    );
  };

  // Verificar se a assinatura está ativa
  const isSubscriptionActive = (): boolean => {
    if (!subscription) return false;
    
    return (
      subscription.status === 'active' || 
      subscription.status === 'trialing'
    );
  };

  // Obter planos disponíveis para o usuário
  const getAvailablePlans = (): Plan[] => {
    // Se não há assinatura ou a assinatura é gratuita, mostrar todos os planos
    if (!subscription || subscription.plan_code === 'FREE') {
      return Object.values(STRIPE_CONFIG.plans);
    }

    // Se a assinatura está cancelada, mostrar todos os planos
    if (subscription.status === 'canceled') {
      return Object.values(STRIPE_CONFIG.plans);
    }

    // Se a assinatura está ativa mas será cancelada no final do período, mostrar todos os planos
    if (subscription.cancel_at_period_end) {
      return Object.values(STRIPE_CONFIG.plans);
    }

    // Se a assinatura está ativa, mostrar apenas planos de upgrade
    const currentPlanIndex = Object.values(STRIPE_CONFIG.plans).findIndex(
      (plan) => plan.id === subscription.plan_code
    );

    if (currentPlanIndex === -1) return Object.values(STRIPE_CONFIG.plans);

    return Object.values(STRIPE_CONFIG.plans).filter((_, index) => index > currentPlanIndex);
  };
  
  // Funções para gerenciar os limites do plano
  const canCreateAppointment = (): boolean => {
    if (!planLimits) return false;
    return planLimits.appointments_remaining > 0;
  };
  
  const canSendWhatsAppMessage = (count: number = 1): boolean => {
    if (!planLimits) return false;
    return planLimits.whatsapp_messages_remaining >= count;
  };
  
  const getRemainingAppointments = (): number => {
    if (!planLimits) return 0;
    return planLimits.appointments_remaining;
  };
  
  const getRemainingWhatsAppMessages = (): number => {
    if (!planLimits) return 0;
    return planLimits.whatsapp_messages_remaining;
  };
  
  const getDaysUntilRenewal = (): number => {
    if (!planLimits) return 0;
    return planLimits.days_remaining;
  };

  return (
    <SubscriptionContext.Provider
      value={{
        currentPlan,
        subscription,
        planLimits,
        isLoading,
        error,
        createCheckoutSession,
        cancelSubscription,
        resumeSubscription,
        fetchSubscription,
        isPlanActive,
        isSubscriptionActive,
        getAvailablePlans,
        canCreateAppointment,
        canSendWhatsAppMessage,
        getRemainingAppointments,
        getRemainingWhatsAppMessages,
        getDaysUntilRenewal,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscription deve ser usado dentro de um SubscriptionProvider');
  }
  return context;
};
