import React, { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Crown, TrendingUp, Calendar } from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

interface PlanUsage {
  appointments_limit: number;
  appointments_used: number;
  appointments_remaining: number;
  whatsapp_messages_limit: number;
  whatsapp_messages_used: number;
  whatsapp_messages_remaining: number;
  plan_name: string;
}

const PlanLimitAlert: React.FC = () => {
  const { user } = useAuth();
  const { currentPlan, planLimits } = useSubscription();
  const navigate = useNavigate();
  const [usage, setUsage] = useState<PlanUsage | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user && planLimits) {
      fetchPlanUsage();
    }
  }, [user, planLimits]);

  const fetchPlanUsage = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .rpc('get_unified_dashboard_metrics', { p_user_id: user?.id });
      
      if (error) {
        console.error('Erro ao buscar uso do plano:', error);
        return;
      }
      
      if (data) {
        // Converter dados unificados para formato esperado
        const usageData = {
          appointments_used: data.usage?.appointments?.used || 0,
          appointments_limit: data.usage?.appointments?.limit || 0,
          whatsapp_messages_used: data.usage?.whatsapp?.used || 0,
          whatsapp_messages_limit: data.usage?.whatsapp?.limit || 0,
          clients_limit: data.usage?.clients?.limit || 0,
          services_limit: data.usage?.services?.limit || 0
        };
        setUsage(usageData);
      }
    } catch (error) {
      console.error('Erro ao buscar uso do plano:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getAppointmentPercentage = () => {
    if (!usage || usage.appointments_limit === 0) return 0;
    return Math.round((usage.appointments_used / usage.appointments_limit) * 100);
  };

  const getWhatsAppPercentage = () => {
    if (!usage || usage.whatsapp_messages_limit === 0) return 0;
    return Math.round((usage.whatsapp_messages_used / usage.whatsapp_messages_limit) * 100);
  };

  const isNearLimit = (percentage: number) => percentage >= 80;
  const isAtLimit = (percentage: number) => percentage >= 100;

  if (isLoading || !usage) {
    return null;
  }

  const appointmentPercentage = getAppointmentPercentage();
  const whatsappPercentage = getWhatsAppPercentage();

  return (
    <div className="space-y-4">
      {/* Alerta principal se próximo ou no limite */}
      {(isNearLimit(appointmentPercentage) || isNearLimit(whatsappPercentage)) && (
        <Alert className={`${
          isAtLimit(appointmentPercentage) || isAtLimit(whatsappPercentage)
            ? 'border-red-200 bg-red-50'
            : 'border-amber-200 bg-amber-50'
        }`}>
          <AlertTriangle className={`h-4 w-4 ${
            isAtLimit(appointmentPercentage) || isAtLimit(whatsappPercentage)
              ? 'text-red-600'
              : 'text-amber-600'
          }`} />
          <AlertDescription className={`${
            isAtLimit(appointmentPercentage) || isAtLimit(whatsappPercentage)
              ? 'text-red-800'
              : 'text-amber-800'
          }`}>
            <strong>
              {isAtLimit(appointmentPercentage) || isAtLimit(whatsappPercentage)
                ? 'Limite atingido!'
                : 'Atenção!'}
            </strong>{' '}
            {isAtLimit(appointmentPercentage) && 'Você atingiu o limite de agendamentos do seu plano. '}
            {isNearLimit(appointmentPercentage) && !isAtLimit(appointmentPercentage) && 'Você está próximo do limite de agendamentos. '}
            {isAtLimit(whatsappPercentage) && 'Você atingiu o limite de mensagens WhatsApp. '}
            {isNearLimit(whatsappPercentage) && !isAtLimit(whatsappPercentage) && 'Você está próximo do limite de mensagens WhatsApp. '}
            <Button
              variant="link"
              className="p-0 h-auto font-semibold underline"
              onClick={() => navigate('/plans')}
            >
              Faça upgrade do seu plano
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Card com detalhes do uso */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Uso do Plano - {usage.plan_name}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Agendamentos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium">Agendamentos</span>
              </div>
              <span className="text-sm text-gray-600">
                {usage.appointments_used} / {usage.appointments_limit}
              </span>
            </div>
            <Progress 
              value={appointmentPercentage} 
              className="h-2"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>{appointmentPercentage}% usado</span>
              <span>{usage.appointments_remaining} restantes</span>
            </div>
          </div>

          {/* WhatsApp Messages */}
          {usage.whatsapp_messages_limit > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 bg-green-500 rounded-sm flex items-center justify-center">
                    <span className="text-white text-xs font-bold">W</span>
                  </div>
                  <span className="text-sm font-medium">Mensagens WhatsApp</span>
                </div>
                <span className="text-sm text-gray-600">
                  {usage.whatsapp_messages_used} / {usage.whatsapp_messages_limit}
                </span>
              </div>
              <Progress 
                value={whatsappPercentage} 
                className="h-2"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>{whatsappPercentage}% usado</span>
                <span>{usage.whatsapp_messages_remaining} restantes</span>
              </div>
            </div>
          )}

          {/* Botão de upgrade se necessário */}
          {currentPlan === 'FREE' && (
            <div className="pt-4 border-t">
              <Button
                onClick={() => navigate('/plans')}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Crown className="h-4 w-4 mr-2" />
                Fazer Upgrade do Plano
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PlanLimitAlert;