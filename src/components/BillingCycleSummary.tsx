import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Calendar, CreditCard, Clock, AlertTriangle, RefreshCw, DollarSign } from 'lucide-react';
import { usePaymentBlock } from '@/hooks/usePaymentBlock';
import { useUnifiedDashboard } from '@/hooks/useUnifiedDashboard';
import { useNavigate } from 'react-router-dom';

const BillingCycleSummary: React.FC = () => {
  const { isBlocked, shouldShowAlert } = usePaymentBlock();
  const navigate = useNavigate();

  const {
    isLoading,
    error,
    refreshData,
    getBillingCycle,
    getFinancialInfo,
    getSubscriptionInfo,
    formatCurrency,
    formatDate
  } = useUnifiedDashboard();

  const billingCycle = getBillingCycle();
  const financialInfo = getFinancialInfo();
  const subscriptionInfo = getSubscriptionInfo();

  const getStatusColor = () => {
    if (isBlocked) return 'destructive';
    if (shouldShowAlert) return 'secondary';
    if (subscriptionInfo?.isActive) return 'default';
    return 'outline';
  };

  const getStatusText = () => {
    if (isBlocked) return 'Bloqueado';
    if (shouldShowAlert) return 'Em atraso';
    if (subscriptionInfo?.isActive) return 'Ativo';
    return 'Inativo';
  };

  // Mostrar loading apenas se não houver dados E estiver carregando
  if (isLoading && !billingCycle) {
    return (
      <Card className="animate-pulse">
        <CardHeader>
          <CardTitle className="h-6 bg-gray-200 rounded" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 rounded" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Mostrar erro apenas se não houver dados E houver erro
  if (error && !billingCycle) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-red-800">Erro ao carregar informações de cobrança</span>
            </div>
            <Button
              onClick={refreshData}
              size="sm"
              variant="outline"
              className="border-red-300 text-red-700 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar novamente
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Se não tem dados mas também não está carregando nem tem erro, mostrar skeleton
  if (!billingCycle || !financialInfo) {
    return (
      <Card className="animate-pulse">
        <CardHeader>
          <CardTitle className="h-6 bg-gray-200 rounded" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 rounded" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const nextBillingInfo = (() => {
    const nextDateStr = billingCycle.nextBillingDate;
    if (!nextDateStr) return { label: '—', isOverdue: false, diffText: '' };
    const nextDate = new Date(nextDateStr);
    const now = new Date();
    const diffDays = Math.ceil((nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const isOverdue = financialInfo.billingStatus === 'past_due' || diffDays < 0;
    return {
      label: formatDate(nextDateStr),
      isOverdue,
      diffText: isOverdue ? `Venceu há ${Math.abs(diffDays)} dias` : `Em ${diffDays} dias`
    };
  })();

  return (
    <div className="space-y-4">
      <Card className={`${isBlocked ? 'border-red-300 bg-red-50' : shouldShowAlert ? 'border-orange-300 bg-orange-50' : 'border-green-200 bg-green-50'}`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Ciclo de Cobrança
            </CardTitle>
            <Badge variant={getStatusColor()}>{getStatusText()}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Progresso do período</span>
              <span className="font-medium">
                {billingCycle.daysUsed} de {billingCycle.totalDays} dias
              </span>
            </div>
            <Progress value={billingCycle.progressPercentage} className="h-2" />
            <div className="flex justify-between text-xs text-gray-500">
              <span>{formatDate(billingCycle.start)}</span>
              <span>{billingCycle.progressPercentage.toFixed(1)}%</span>
              <span>{formatDate(billingCycle.end)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Próxima Cobrança</span>
              </div>
              <div className="pl-6">
                <div className="text-lg font-bold text-gray-900">
                  {formatCurrency(financialInfo.currentPlanValue)}
                </div>
                {nextBillingInfo.diffText && (
                  <div className={`text-sm ${nextBillingInfo.isOverdue ? 'text-red-600' : 'text-gray-600'}`}>
                    {nextBillingInfo.diffText}
                  </div>
                )}
                <div className="text-xs text-gray-500">{nextBillingInfo.label}</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Período Restante</span>
              </div>
              <div className="pl-6">
                <div className="text-lg font-bold text-gray-900">{billingCycle.daysRemaining} dias</div>
                <div className="text-sm text-gray-600">{billingCycle.isActive ? 'Período ativo' : 'Período vencido'}</div>
                <div className="text-xs text-gray-500">Até {formatDate(billingCycle.end)}</div>
              </div>
            </div>
          </div>

          {financialInfo.lastPaymentDate && (
            <div className="pt-3 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium">Último Pagamento</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">{formatCurrency(financialInfo.lastPaymentAmount)}</div>
                  <div className="text-xs text-gray-500">{formatDate(financialInfo.lastPaymentDate)}</div>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            {(isBlocked || shouldShowAlert) && (
              <Button onClick={() => navigate('/app/subscription?blocked=true')} className="flex-1 bg-red-600 hover:bg-red-700 text-white">
                <CreditCard className="h-4 w-4 mr-2" />
                Regularizar Pagamento
              </Button>
            )}
            <Button onClick={refreshData} variant="outline" className={isBlocked || shouldShowAlert ? 'flex-1' : 'w-full'}>
              Atualizar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BillingCycleSummary;
