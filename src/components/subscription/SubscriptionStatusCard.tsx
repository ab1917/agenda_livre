import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, CreditCard, CheckCircle, AlertTriangle, Lock } from 'lucide-react';
import { useUnifiedDashboard } from '@/hooks/useUnifiedDashboard';
import { usePaymentBlock } from '@/hooks/usePaymentBlock';
import { formatPrice, getPlanById } from '@/config/stripe';

/**
 * Componente para exibir o status da assinatura atual no dashboard
 */
const SubscriptionStatusCard: React.FC = () => {
  const navigate = useNavigate();
  
  // Usar hook unificado como fonte única da verdade
  const {
    data,
    isLoading,
    error,
    getBillingCycle,
    formatDate,
    formatCurrency
  } = useUnifiedDashboard();
  
  // Sistema de bloqueio por atraso
  const {
    isBlocked,
    overdueStatus,
    shouldShowAlert,
    daysOverdue,
    gracePeriodRemaining
  } = usePaymentBlock();
  
  // Obter dados unificados
  const subscriptionInfo = data?.subscription;
  const financialInfo = data?.financial;
  const billingCycle = getBillingCycle();
  
  // Obter detalhes do plano atual
  const currentPlanDetails = subscriptionInfo?.planName ? 
    getPlanById(subscriptionInfo.planName.toUpperCase()) : 
    getPlanById('FREE');
  
  // Dados já vêm processados do hook unificado - não precisa de useEffect
  
  // Determinar o status da assinatura usando dados unificados
  const getSubscriptionStatus = () => {
    // Verificar primeiro se há bloqueio por atraso
    if (isBlocked && overdueStatus) {
      return 'blocked';
    }
    
    // Verificar se há atraso mas ainda no período de carência
    if (shouldShowAlert && overdueStatus && !isBlocked) {
      return 'overdue';
    }
    
    // Usar dados unificados
    if (!subscriptionInfo) return 'free';
    
    if (subscriptionInfo.isActive && subscriptionInfo.status === 'active') {
      return 'active';
    } else if (financialInfo?.billingStatus === 'past_due') {
      return 'problem';
    } else {
      return 'inactive';
    }
  };
  
  const subscriptionStatus = getSubscriptionStatus();
  
  // Determinar o ícone e cor do status
  const getStatusDisplay = () => {
    switch (subscriptionStatus) {
      case 'blocked':
        return {
          icon: <Lock className="h-4 w-4 text-red-600" />,
          text: `Bloqueada (${daysOverdue} dias atraso)`,
          color: 'bg-red-100 text-red-800 border-red-300',
        };
      case 'overdue':
        return {
          icon: <AlertTriangle className="h-4 w-4 text-orange-600" />,
          text: `Em atraso (${gracePeriodRemaining} dias restantes)`,
          color: 'bg-orange-100 text-orange-800 border-orange-300',
        };
      case 'active':
        return {
          icon: <CheckCircle className="h-4 w-4 text-green-500" />,
          text: 'Ativa',
          color: 'bg-green-100 text-green-800',
        };
      case 'canceling':
        return {
          icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
          text: 'Cancelamento agendado',
          color: 'bg-amber-100 text-amber-800',
        };
      case 'problem':
        return {
          icon: <AlertTriangle className="h-4 w-4 text-red-500" />,
          text: 'Problema de pagamento',
          color: 'bg-red-100 text-red-800',
        };
      case 'free':
      default:
        return {
          icon: <CheckCircle className="h-4 w-4 text-blue-500" />,
          text: 'Plano Gratuito',
          color: 'bg-blue-100 text-blue-800',
        };
    }
  };
  
  const statusDisplay = getStatusDisplay();
  
  if (isLoading) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="animate-pulse flex space-x-4">
            <div className="flex-1 space-y-4 py-1">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg">Sua Assinatura</CardTitle>
          <Badge className={statusDisplay.color}>
            <span className="flex items-center gap-1">
              {statusDisplay.icon}
              {statusDisplay.text}
            </span>
          </Badge>
        </div>
        <CardDescription>
          {subscriptionInfo?.planName || 'Plano Gratuito'}
        </CardDescription>
      </CardHeader>
      <CardContent className="pb-2">
        <div className="space-y-2">
          {subscriptionInfo?.planName !== 'FREE' && financialInfo?.currentPlanValue && (
            <div className="text-xl font-bold">
              {formatCurrency(financialInfo.currentPlanValue)}/mês
            </div>
          )}
          
          {/* Usar dados unificados para próxima cobrança */}
          {subscriptionInfo?.isActive && billingCycle?.nextBillingDate && (
            <div className="flex items-center text-sm text-muted-foreground">
              <Calendar className="h-4 w-4 mr-2" />
              <span>
                Próxima cobrança em {formatDate(billingCycle.nextBillingDate)}
              </span>
            </div>
          )}
          
          {/* Mostrar ID da subscription se disponível */}
          {data && (
            <div className="flex items-center text-sm text-muted-foreground">
              <CreditCard className="h-4 w-4 mr-2" />
              <span>ID: {subscriptionInfo?.planName?.substring(0, 8) || 'N/A'}...</span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        {/* Alerta de bloqueio/atraso */}
        {isBlocked && (
          <div className="w-full p-3 bg-red-50 border border-red-200 rounded-lg text-sm">
            <div className="flex items-center gap-2 text-red-800 font-medium mb-1">
              <Lock className="h-4 w-4" />
              Serviços Bloqueados
            </div>
            <p className="text-red-700 text-xs">
              Agendamentos, WhatsApp e outras funcionalidades estão bloqueadas devido ao atraso no pagamento.
            </p>
          </div>
        )}
        
        {shouldShowAlert && !isBlocked && (
          <div className="w-full p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm">
            <div className="flex items-center gap-2 text-orange-800 font-medium mb-1">
              <AlertTriangle className="h-4 w-4" />
              Pagamento em Atraso
            </div>
            <p className="text-orange-700 text-xs">
              Regularize seu pagamento em até {gracePeriodRemaining} dias para evitar o bloqueio dos serviços.
            </p>
          </div>
        )}
        
        <Button 
          variant={isBlocked || shouldShowAlert ? "default" : "outline"}
          className={`w-full ${isBlocked || shouldShowAlert ? 'bg-red-600 hover:bg-red-700' : ''}`}
          onClick={() => navigate(
            isBlocked || shouldShowAlert ? '/app/subscription?blocked=true' :
            !subscriptionInfo?.isActive ? '/app/plans' : '/app/subscription'
          )}
        >
          {isBlocked || shouldShowAlert ? 'Regularizar Pagamento' :
           !subscriptionInfo?.isActive ? 'Ver planos disponíveis' : 'Gerenciar assinatura'}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default SubscriptionStatusCard;
