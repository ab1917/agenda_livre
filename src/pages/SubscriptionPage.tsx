import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import { Loader2, AlertCircle, CreditCard, Calendar, CheckCircle, RefreshCw, Info, AlertTriangle, Clock, XCircle, HelpCircle, TrendingUp } from 'lucide-react';
import CustomCheckout from '@/components/subscription/CustomCheckout';
import PaymentHistory from '@/components/PaymentHistory';
import SubscriptionManager from '@/components/SubscriptionManager';
import BillingCycleCard from '@/components/subscription/BillingCycleCard';
import { PaymentNotificationHistory } from '@/components/subscription/PaymentNotificationHistory';
import { useEnhancedSubscription } from '@/hooks/useEnhancedSubscription';
import { useUserMetrics } from '@/hooks/useUserMetrics';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { formatPrice, getPlanById } from '@/config/stripe';

const SubscriptionPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isBlocked = searchParams.get('blocked') === 'true';
  
  // Usar novo sistema de métricas baseado no ciclo atual
  const {
    metrics: userMetrics,
    loading: userMetricsLoading,
    error: userMetricsError,
    updateMetrics,
    hasActiveCycle,
    hasActiveSubscription,
    daysRemaining,
    appointmentUsagePercentage,
    whatsappUsagePercentage,
    formattedDates,
    cycleStatus
  } = useUserMetrics();

  // Calcular porcentagens de serviços e clientes
  const servicesUsagePercentage = userMetrics 
    ? Math.round((userMetrics.usage.services.used / userMetrics.usage.services.limit) * 100) 
    : 0;
  const clientsUsagePercentage = userMetrics 
    ? Math.round((userMetrics.usage.clients.used / userMetrics.usage.clients.limit) * 100) 
    : 0;

  // Hook para verificar status de atraso de pagamento
  const {
    isOverdue,
    daysOverdue: daysPastDue,
    isBlocked: paymentBlocked,
    nextBillingDate: formattedNextBilling,
    gracePeriodRemaining
  } = usePaymentStatus();
  
  const shouldShowWarning = isOverdue && !paymentBlocked;
  const overdueStatus = isOverdue ? { daysOverdue: daysPastDue } : null;
  const formattedGracePeriodEnd = gracePeriodRemaining > 0 ? `${gracePeriodRemaining} dias restantes` : null;
  const overdueMessage = paymentBlocked ? `Pagamento em atraso há ${daysPastDue} dias` : null;

  // Fallback para hook antigo se necessário
  const {
    subscriptionData,
    isLoading,
    error,
    retryCount,
    refreshSubscription,
    retryLoad,
    getSubscriptionInfo,
    getPaymentInfo,
    getPeriodInfo,
    getLimitsInfo,
    getDataQuality,
    getRecommendations,
    shouldShowAlert,
    needsUserAction,
    hasData,
    isHighQuality,
    hasPaymentHistory,
    canRetry
  } = useEnhancedSubscription();

  // Priorizar novo sistema de métricas
  const shouldUseNewMetrics = userMetrics && !userMetricsError && hasActiveCycle;
  
  // Obter informações específicas (fallback para sistema antigo)
  const subscriptionInfo = getSubscriptionInfo();
  const paymentInfo = getPaymentInfo();
  const periodInfo = getPeriodInfo();
  const limitsInfo = getLimitsInfo();
  const dataQuality = getDataQuality();
  const recommendations = getRecommendations();

  // Obter detalhes do plano atual usando o nome do plano quando o código não estiver disponível
  const mapNameToPlanId = (name: string): PlanId => {
    const n = name.toLowerCase();
    if (n.includes('super')) return 'SUPER_PLUS';
    if (n.includes('pro')) return 'PRO';
    if (n.includes('start')) return 'START';
    return 'FREE';
  };

  // Priorizar planId do novo sistema de métricas (mais confiável)
  const currentPlanDetails = (() => {
    if (userMetrics?.subscription?.planName) {
      return getPlanById(mapNameToPlanId(userMetrics.subscription.planName));
    }
    if (subscriptionInfo?.planName) {
      return getPlanById(mapNameToPlanId(subscriptionInfo.planName));
    }
    return getPlanById('FREE');
  })();
  
  // Verificação de segurança
  if (!currentPlanDetails) {
    console.error('Erro: currentPlanDetails é undefined, usando plano FREE como fallback');
    return <div>Erro ao carregar informações da assinatura</div>;
  }

  // Data Quality Indicator Component
  const DataQualityIndicator: React.FC = () => {
    if (!dataQuality || !dataQuality.hasCorrections) return null;

    const qualityColor = dataQuality.score === 'high' ? 'green' : 
                        dataQuality.score === 'medium' ? 'yellow' : 'red';
    
    return (
      <Alert className="mb-4 border-blue-200 bg-blue-50">
        <Info className="h-4 w-4" />
        <AlertTitle className="flex items-center gap-2">
          Informações sobre Qualidade dos Dados
          <Badge variant="outline" className={`text-${qualityColor}-700 border-${qualityColor}-300`}>
            Qualidade: {dataQuality.score === 'high' ? 'Alta' : 
                       dataQuality.score === 'medium' ? 'Média' : 'Baixa'}
          </Badge>
        </AlertTitle>
        <AlertDescription>
          <div className="mt-2 space-y-1">
            <div className="text-sm text-blue-700 mb-2">
              <strong>Fontes de dados:</strong> {dataQuality.sources.join(', ')}
            </div>
            {dataQuality.corrections.map((correction, index) => (
              <div key={index} className="text-sm text-blue-700">
                • {correction}
              </div>
            ))}
          </div>
        </AlertDescription>
      </Alert>
    );
  };

  // Status Icon Component
  const StatusIcon: React.FC<{ iconName: string; className?: string }> = ({ iconName, className = "h-5 w-5" }) => {
    const icons = {
      CheckCircle,
      AlertTriangle,
      Clock,
      XCircle,
      AlertCircle,
      CreditCard,
      HelpCircle
    };
    
    const IconComponent = icons[iconName as keyof typeof icons] || HelpCircle;
    return <IconComponent className={className} />;
  };

  if (isLoading || userMetricsLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Carregando dados da assinatura...</p>
        {retryCount > 0 && (
          <p className="text-xs text-muted-foreground">
            Tentativa {retryCount + 1} de 3...
          </p>
        )}
        {retryCount >= 2 && canRetry && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={retryLoad}
            className="mt-2"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Tentar novamente
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-6xl">
      <h1 className="text-3xl font-bold mb-6">Gerenciar Assinatura</h1>

      {/* Alerta de Acesso Bloqueado */}
      {(isBlocked || paymentBlocked) && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Acesso Bloqueado por Atraso de Pagamento</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>
              Seu acesso às funcionalidades principais foi bloqueado devido ao atraso no pagamento.
            </p>
            {overdueStatus && (
              <div className="space-y-2 text-sm">
                <p><strong>Dias em atraso:</strong> {daysPastDue} dias</p>
                <p><strong>Vencimento:</strong> {formattedNextBilling}</p>
                <p><strong>Status:</strong> {overdueMessage}</p>
              </div>
            )}
            <p className="text-sm">
              Para reativar seu acesso, efetue o pagamento em atraso usando uma das opções abaixo.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {/* Alerta de Pagamento em Atraso (sem bloqueio) */}
      {isOverdue && !paymentBlocked && shouldShowWarning && (
        <Alert variant="default" className="mb-6 border-orange-200 bg-orange-50">
          <Clock className="h-4 w-4 text-orange-600" />
          <AlertTitle className="text-orange-800">Pagamento em Atraso</AlertTitle>
          <AlertDescription className="space-y-2 text-orange-700">
            <p>
              Seu pagamento venceu em <strong>{formattedNextBilling}</strong> ({daysPastDue} dias atrás).
            </p>
            <p className="text-sm">
              Você tem até <strong>{formattedGracePeriodEnd}</strong> para efetuar o pagamento antes do bloqueio.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {(error || userMetricsError) && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Erro ao carregar dados da assinatura</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{userMetricsError || error}</p>
            {canRetry && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={retryLoad}
                className="mt-2"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar novamente
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Data Quality Indicator */}
      <DataQualityIndicator />

      {/* Alertas baseados nos dados */}
      {shouldShowAlert('cancellation') && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Cancelamento Agendado</AlertTitle>
          <AlertDescription>
            Sua assinatura será cancelada em {periodInfo?.formattedEnd}. 
            Você ainda terá acesso até essa data.
          </AlertDescription>
        </Alert>
      )}

      {shouldShowAlert('payment_failed') && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Problema com Pagamento</AlertTitle>
          <AlertDescription>
            Houve um problema com seu último pagamento. 
            Verifique seus dados de pagamento para evitar interrupções no serviço.
          </AlertDescription>
        </Alert>
      )}

      {shouldShowAlert('limit_warning') && (
        <Alert className="mb-6 border-yellow-200 bg-yellow-50">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertTitle className="text-yellow-800">Limite Próximo</AlertTitle>
          <AlertDescription className="text-yellow-700">
            Você está próximo do limite de uso do seu plano. 
            Considere fazer upgrade para evitar interrupções.
          </AlertDescription>
        </Alert>
      )}

      {/* Recomendações */}
      {recommendations.length > 0 && (
        <Alert className="mb-6 border-blue-200 bg-blue-50">
          <TrendingUp className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-800">Recomendações</AlertTitle>
          <AlertDescription className="text-blue-700">
            <ul className="mt-2 space-y-1">
              {recommendations.map((rec, index) => (
                <li key={index}>• {rec}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Card do Plano Atual - Enhanced */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Plano Atual
            {subscriptionInfo && (
              <Badge 
                variant="outline" 
                className={`${
                  subscriptionInfo.isActive ? 'text-green-700 border-green-300' : 'text-red-700 border-red-300'
                }`}
              >
                <CheckCircle className="h-3 w-3 mr-1" />
                {subscriptionInfo.isActive ? 'Ativo' : 'Inativo'}
              </Badge>
            )}
            {dataQuality && (
              <Badge variant="outline" className="text-xs">
                Qualidade: {dataQuality.score === 'high' ? 'Alta' : dataQuality.score === 'medium' ? 'Média' : 'Baixa'}
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Detalhes da sua assinatura com dados integrados do Stripe
            {hasPaymentHistory && (
              <span className="ml-2 text-green-600">• Histórico de pagamentos disponível</span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-8 lg:grid-cols-4">
            {/* Seção do Plano */}
            <div className="lg:col-span-1">
              <div className="text-center lg:text-left">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
                  subscriptionInfo?.isActive ? 'bg-green-100' : 'bg-gray-100'
                }`}>
                  <CheckCircle className={`h-8 w-8 ${
                    subscriptionInfo?.isActive ? 'text-green-600' : 'text-gray-600'
                  }`} />
                </div>
                <h3 className="font-semibold text-xl mb-2">{currentPlanDetails.name}</h3>
                {subscriptionInfo?.planCode !== 'FREE' ? (
                  <div>
                    <p className="text-3xl font-bold text-primary">
                      {formatPrice(currentPlanDetails.price)}
                      <span className="text-sm font-normal text-muted-foreground">/mês</span>
                    </p>
                    {paymentInfo?.lastPayment && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Último pagamento: {paymentInfo.lastPayment.paymentDate}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-lg font-medium text-muted-foreground">Gratuito</p>
                )}
              </div>
            </div>

            {/* Seção de Informações da Assinatura - Enhanced */}
            <div className="lg:col-span-2">
              <div className="space-y-4">
                <h4 className="font-medium text-lg mb-3">Informações da Assinatura</h4>
                
                {/* Novo Sistema de Métricas */}
                {shouldUseNewMetrics && userMetrics ? (
                   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                     <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
                       <Calendar className="h-5 w-5 text-primary mt-0.5" />
                       <div>
                         <p className="text-sm font-medium">Período Atual (Ciclo)</p>
                         <p className="text-sm text-muted-foreground">
                           {formattedDates ? `${formattedDates.cycleStart} - ${formattedDates.cycleEnd}` : 'Não disponível'}
                         </p>
                         <p className="text-xs text-muted-foreground mt-1">
                           Status: {userMetrics.billingCycle.isActive ? '✅ Ativo' : '❌ Inativo'}
                         </p>
                       </div>
                     </div>

                     <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
                       <Calendar className="h-5 w-5 text-primary mt-0.5" />
                       <div>
                         <p className="text-sm font-medium">Próxima Cobrança</p>
                         <p className="text-sm text-muted-foreground">
                           {formattedDates?.nextBilling || 'Não disponível'}
                         </p>
                         <p className="text-xs text-muted-foreground mt-1">
                           {daysRemaining} dias restantes
                         </p>
                       </div>
                     </div>

                     <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
                       <CreditCard className="h-5 w-5 text-primary mt-0.5" />
                       <div>
                         <p className="text-sm font-medium">Status da Assinatura</p>
                         <p className="text-sm text-muted-foreground">
                           {hasActiveSubscription ? 'Ativa' : 'Inativa'}
                         </p>
                         <p className="text-xs text-muted-foreground mt-1">
                           Plano: {userMetrics.subscription.planId}
                         </p>
                       </div>
                     </div>
                   </div>
                ) : (
                  /* Fallback para sistema antigo */
                  subscriptionInfo && subscriptionInfo.isActive ? (
                   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                     <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
                       <Calendar className="h-5 w-5 text-primary mt-0.5" />
                       <div>
                         <p className="text-sm font-medium">Período Atual</p>
                         <p className="text-sm text-muted-foreground">
                           {periodInfo ? `${periodInfo.formattedStart} - ${periodInfo.formattedEnd}` : 'Não disponível'}
                         </p>
                         {periodInfo && (
                           <p className="text-xs text-muted-foreground mt-1">
                             {periodInfo.progressPercentage}% concluído
                           </p>
                         )}
                       </div>
                     </div>

                     <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
                       <Calendar className="h-5 w-5 text-primary mt-0.5" />
                       <div>
                         <p className="text-sm font-medium">
                           {subscriptionInfo.cancelAtPeriodEnd ? 'Acesso até' : 'Próxima cobrança'}
                         </p>
                         <p className="text-sm text-muted-foreground">
                           {periodInfo?.formattedEnd || 'Não disponível'}
                         </p>
                         {periodInfo && periodInfo.daysRemaining > 0 && (
                           <p className="text-xs text-muted-foreground mt-1">
                             {periodInfo.daysRemaining} dias restantes
                           </p>
                         )}
                       </div>
                     </div>

                     <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
                       <CreditCard className="h-5 w-5 text-primary mt-0.5" />
                       <div>
                         <p className="text-sm font-medium">Status do Pagamento</p>
                         <p className="text-sm text-muted-foreground">
                           {paymentInfo?.lastPayment?.status === 'succeeded' ? 'Em dia' : 
                            paymentInfo?.lastPayment?.status === 'failed' ? 'Falhou' : 'Sem dados'}
                         </p>
                         <p className="text-xs text-muted-foreground mt-1">
                           ID: {subscriptionInfo.id.substring(0, 12)}...
                         </p>
                       </div>
                     </div>
                   </div>
                ) : (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div>
                        <h5 className="font-medium text-blue-900">Plano Gratuito Ativo</h5>
                        <p className="text-sm text-blue-700 mt-1">
                          Você está usando o plano gratuito com recursos limitados.
                          Faça upgrade para desbloquear mais funcionalidades.
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Novo Sistema - Limits Display */}
                {shouldUseNewMetrics && userMetrics && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <h5 className="text-sm font-medium mb-3">Uso do Plano (Ciclo Atual)</h5>
                    <div className="space-y-3">
                      {/* Agendamentos */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-sm text-muted-foreground">Agendamentos</p>
                          <p className="text-sm font-medium">
                            {userMetrics.usage.appointments.used} / {userMetrics.usage.appointments.limit}
                          </p>
                        </div>
                        <Progress 
                          value={appointmentUsagePercentage} 
                          className="h-2"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {userMetrics.usage.appointments.limit - userMetrics.usage.appointments.used} restantes ({appointmentUsagePercentage}%)
                        </p>
                      </div>

                      {/* WhatsApp */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-sm text-muted-foreground">Mensagens WhatsApp</p>
                          <p className="text-sm font-medium">
                            {userMetrics.usage.whatsappMessages.used} / {userMetrics.usage.whatsappMessages.limit}
                          </p>
                        </div>
                        <Progress 
                          value={whatsappUsagePercentage} 
                          className="h-2"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {userMetrics.usage.whatsappMessages.limit - userMetrics.usage.whatsappMessages.used} restantes ({whatsappUsagePercentage}%)
                        </p>
                      </div>

                      {/* Serviços */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-sm text-muted-foreground">Serviços</p>
                          <p className="text-sm font-medium">
                            {userMetrics.usage.services.used} / {userMetrics.usage.services.limit}
                          </p>
                        </div>
                        <Progress 
                          value={servicesUsagePercentage} 
                          className="h-2"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {userMetrics.usage.services.limit - userMetrics.usage.services.used} restantes ({servicesUsagePercentage}%)
                        </p>
                      </div>

                      {/* Clientes */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-sm text-muted-foreground">Clientes</p>
                          <p className="text-sm font-medium">
                            {userMetrics.usage.clients.used} / {userMetrics.usage.clients.limit}
                          </p>
                        </div>
                        <Progress 
                          value={clientsUsagePercentage} 
                          className="h-2"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {userMetrics.usage.clients.limit - userMetrics.usage.clients.used} restantes ({clientsUsagePercentage}%)
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Fallback para sistema antigo */}
                {!shouldUseNewMetrics && limitsInfo && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <h5 className="text-sm font-medium mb-3">Uso do Plano</h5>
                    <div className="space-y-3">
                      {/* Agendamentos */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-sm text-muted-foreground">Agendamentos</p>
                          <p className="text-sm font-medium">
                            {limitsInfo.appointments.used} / {limitsInfo.appointments.limit}
                          </p>
                        </div>
                        <Progress 
                          value={limitsInfo.appointments.percentage} 
                          className="h-2"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {limitsInfo.appointments.remaining} restantes ({limitsInfo.appointments.percentage}%)
                        </p>
                      </div>

                      {/* WhatsApp */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <p className="text-sm text-muted-foreground">Mensagens WhatsApp</p>
                          <p className="text-sm font-medium">
                            {limitsInfo.whatsapp.used} / {limitsInfo.whatsapp.limit}
                          </p>
                        </div>
                        <Progress 
                          value={limitsInfo.whatsapp.percentage} 
                          className="h-2"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {limitsInfo.whatsapp.remaining} restantes ({limitsInfo.whatsapp.percentage}%)
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Seção de Ações - Enhanced */}
            <div className="lg:col-span-1">
              <div className="space-y-4">
                {/* Indicador de ação necessária */}
                {needsUserAction && (
                  <Alert className="bg-red-50 border-red-200">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <AlertTitle className="text-red-800">Ação Necessária</AlertTitle>
                    <AlertDescription className="text-xs text-red-700">
                      Sua assinatura requer atenção. Verifique os alertas acima.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Estatísticas de pagamento */}
                {hasPaymentHistory && paymentInfo && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <h5 className="text-sm font-medium text-green-900 mb-2">Histórico de Pagamentos</h5>
                    <div className="text-xs text-green-700 space-y-1">
                      <div>Total de pagamentos: {paymentInfo.history.length}</div>
                      <div>Último pagamento: {paymentInfo.lastPayment?.paymentDate}</div>
                      <div>Status: {paymentInfo.lastPayment?.status === 'succeeded' ? '✅ Bem-sucedido' : '❌ Falhou'}</div>
                    </div>
                  </div>
                )}

                {/* Progresso do período */}
                {periodInfo && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <h5 className="text-sm font-medium text-blue-900 mb-2">Progresso do Período</h5>
                    <Progress value={periodInfo.progressPercentage} className="h-2 mb-2" />
                    <div className="text-xs text-blue-700">
                      {periodInfo.daysUsed} de {periodInfo.totalDays} dias ({periodInfo.progressPercentage}%)
                    </div>
                  </div>
                )}
                
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={shouldUseNewMetrics ? updateMetrics : refreshSubscription}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Atualizar Dados
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate('/app')}
                  >
                    Voltar para o Dashboard
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Novo Card de Ciclo de Cobrança */}
      <BillingCycleCard className="mb-6" />

      {/* Seções de Gerenciamento */}
      <div className="grid gap-6 lg:grid-cols-1">
        {/* Gerenciamento de Assinatura */}
        <SubscriptionManager onSubscriptionChange={() => window.location.reload()} />
      </div>

      {/* Seções Planos e Histórico - Largura Total */}
      <div className="mt-6">
        <Tabs defaultValue="plans">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="plans">Planos Disponíveis</TabsTrigger>
            <TabsTrigger value="history">Histórico de Pagamentos</TabsTrigger>
            <TabsTrigger value="notifications">Notificações</TabsTrigger>
            <TabsTrigger value="manage">Gerenciar</TabsTrigger>
          </TabsList>
          <TabsContent value="plans" className="pt-6">
            <CustomCheckout onBack={() => navigate('/app')} />
          </TabsContent>
          <TabsContent value="history" className="pt-6">
            <PaymentHistory />
          </TabsContent>
          <TabsContent value="notifications" className="pt-6">
            <PaymentNotificationHistory />
          </TabsContent>
          <TabsContent value="manage" className="pt-6">
            <SubscriptionManager onSubscriptionChange={() => window.location.reload()} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SubscriptionPage;
