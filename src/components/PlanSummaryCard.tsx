import React, { useState, useEffect } from 'react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { Crown, ArrowUpRight, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '@/config/stripe';
import { supabase } from '@/integrations/supabase/singletonClient';
import { useAuth } from '@/contexts/AuthContext';

const PlanSummaryCard: React.FC = () => {
  const { planLimits: contextPlanLimits, subscription: contextSubscription } = useSubscription();
  const { user } = useAuth();
  const [localPlanLimits, setLocalPlanLimits] = useState<any>(null);
  const [localSubscription, setLocalSubscription] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Buscar dados diretamente do Supabase se o contexto falhar
  useEffect(() => {
    const fetchDirectData = async () => {
      if (contextPlanLimits || !user) return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        // Buscar limites do plano usando função unificada
        const { data: unifiedData, error: limitsError } = await supabase
          .rpc('get_unified_dashboard_metrics', { p_user_id: user.id });
          
        if (limitsError) throw limitsError;
        
        // Extrair dados de plan_limits da resposta unificada
        const limitsData = unifiedData ? {
          appointments_used: unifiedData.usage?.appointments?.used || 0,
          appointments_limit: unifiedData.usage?.appointments?.limit || 0,
          whatsapp_messages_used: unifiedData.usage?.whatsapp?.used || 0,
          whatsapp_messages_limit: unifiedData.usage?.whatsapp?.limit || 0,
          clients_limit: unifiedData.usage?.clients?.limit || 0,
          services_limit: unifiedData.usage?.services?.limit || 0,
          current_period_start: unifiedData.billing_cycle?.start,
          current_period_end: unifiedData.billing_cycle?.end,
          plan_name: unifiedData.subscription?.plan_name
        } : null;
        
        if (limitsData) {
          setLocalPlanLimits(limitsData);
        }
        
        // Buscar assinatura diretamente
        const { data: subscriptionData, error: subscriptionError } = await supabase
          .from('subscriptions')
          .select(`
            id,
            plan_id,
            status,
            current_period_end,
            cancel_at_period_end,
            plans(code, name, price)
          `)
          .eq('user_id', user.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1);
          
        if (subscriptionError && subscriptionError.code !== 'PGRST116') throw subscriptionError;
        
        if (subscriptionData && subscriptionData[0]) {
          const subData = subscriptionData[0];
          const planData = subData.plans;
          
          setLocalSubscription({
            id: subData.id,
            plan_id: subData.plan_id,
            plan_code: planData.code,
            plan_name: planData.name,
            price: planData.price,
            status: subData.status,
            current_period_end: subData.current_period_end,
            cancel_at_period_end: subData.cancel_at_period_end,
          });
        }
      } catch (err: any) {
        console.error('Erro ao buscar dados do plano diretamente:', err);
        setError('Não foi possível carregar os dados do plano.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDirectData();
  }, [user, contextPlanLimits]);
  
  // Usar dados do contexto ou dados locais
  const planLimits = contextPlanLimits || localPlanLimits;
  const subscription = contextSubscription || localSubscription;

  if (!planLimits || isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-2/3 mb-4"></div>
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 mb-6">
        <div className="text-center">
          <p className="text-red-500">Erro ao carregar dados do plano</p>
          <p className="text-sm text-gray-600 mt-2">Por favor, recarregue a página ou entre em contato com o suporte.</p>
        </div>
      </div>
    );
  }

  const isPaidPlan = subscription && subscription.price > 0;
  const appointmentsPercentage = planLimits.appointments_limit > 0 
    ? Math.min(Math.round((planLimits.appointments_used / planLimits.appointments_limit) * 100), 100) 
    : 0;

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 mb-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div className="mb-4 md:mb-0">
          <div className="flex items-center mb-2">
            <Crown className="h-5 w-5 text-amber-500 mr-2" />
            <h2 className="text-xl font-semibold text-gray-900">
              Plano {planLimits.plan_name}
            </h2>
            {isPaidPlan && (
              <span className="ml-2 text-sm bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                Ativo
              </span>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-sm text-gray-600">
              {planLimits.appointments_limit === 0 ? (
                <span>Agendamentos ilimitados</span>
              ) : (
                <span>
                  <span className="font-medium">{planLimits.appointments_used}</span> de{' '}
                  <span className="font-medium">{planLimits.appointments_limit}</span> agendamentos utilizados
                  {appointmentsPercentage >= 80 && (
                    <span className="ml-2 text-amber-600 text-xs font-medium">
                      ({100 - appointmentsPercentage}% restantes)
                    </span>
                  )}
                </span>
              )}
            </p>
            {isPaidPlan && (
              <p className="text-sm text-gray-600">
                Renovação em <span className="font-medium">{planLimits.days_remaining} dias</span>
              </p>
            )}
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <Link 
            to="/app/dashboard/stats" 
            className="flex items-center justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none"
          >
            Ver estatísticas
          </Link>
          <Link 
            to={isPaidPlan ? "/app/subscription" : "/app/plans"} 
            className="flex items-center justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none"
          >
            {isPaidPlan ? 'Gerenciar plano' : 'Fazer upgrade'} <ArrowUpRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </div>
      
      {isPaidPlan && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Benefícios do seu plano:</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {planLimits.appointments_limit === 0 && (
              <div className="flex items-center">
                <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                <span className="text-sm text-gray-600">Agendamentos ilimitados</span>
              </div>
            )}
            {planLimits.whatsapp_messages_limit > 0 && (
              <div className="flex items-center">
                <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                <span className="text-sm text-gray-600">
                  {planLimits.whatsapp_messages_limit} mensagens WhatsApp
                </span>
              </div>
            )}
            <div className="flex items-center">
              <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
              <span className="text-sm text-gray-600">
                Até {planLimits.clients_limit} clientes
              </span>
            </div>
            <div className="flex items-center">
              <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
              <span className="text-sm text-gray-600">
                Até {planLimits.services_limit} serviços
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanSummaryCard;
