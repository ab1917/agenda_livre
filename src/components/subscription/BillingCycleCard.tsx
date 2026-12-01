import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, CreditCard, Clock, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import { stripePaymentService, BillingCycleInfo } from '@/services/StripePaymentService';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface BillingCycleCardProps {
  className?: string;
}

const BillingCycleCard: React.FC<BillingCycleCardProps> = ({ className }) => {
  const { user } = useAuth();
  const [billingInfo, setBillingInfo] = useState<BillingCycleInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBillingInfo = async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Buscar em paralelo: último pagamento + subscription (para current_period_end correto)
      const [paymentInfo, subscriptionResult] = await Promise.allSettled([
        stripePaymentService.getLastPayment(user.id),
        supabase
          .from('subscriptions')
          .select('current_period_end, status, plan_id, plans(name, price)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single()
      ]);

      const info = paymentInfo.status === 'fulfilled' ? paymentInfo.value : null;
      const subData = subscriptionResult.status === 'fulfilled' ? subscriptionResult.value.data : null;

      if (info && subData?.current_period_end) {
        // Usar current_period_end da subscription se for mais recente que stripe_payments
        const subEnd = new Date(subData.current_period_end);
        const paymentEnd = new Date(info.currentPeriodEnd);
        
        if (subEnd > paymentEnd) {
          const now = new Date();
          const daysUntil = Math.ceil((subEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          info.currentPeriodEnd = subData.current_period_end;
          info.nextBillingDate = subData.current_period_end;
          info.daysUntilNextBilling = Math.max(0, daysUntil);
          info.isActive = daysUntil > 0;
        }
      }

      setBillingInfo(info);

      if (!info) {
        setError('Nenhum histórico de pagamento encontrado');
      }
    } catch (err) {
      console.error('Erro ao carregar informações de cobrança:', err);
      setError('Erro ao carregar informações de cobrança');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBillingInfo();
  }, [user?.id]);

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    } catch {
      return 'Data inválida';
    }
  };

  const formatAmount = (amountCents: number) => {
    return `R$ ${(amountCents / 100).toFixed(2)}`;
  };

  const getBillingStatus = () => {
    if (!billingInfo) return { color: 'gray', text: 'Sem dados', icon: AlertCircle };

    if (billingInfo.daysUntilNextBilling <= 0) {
      return { color: 'red', text: 'Vencido', icon: AlertCircle };
    } else if (billingInfo.daysUntilNextBilling <= 7) {
      return { color: 'yellow', text: 'Próximo ao vencimento', icon: Clock };
    } else {
      return { color: 'green', text: 'Ativo', icon: CheckCircle };
    }
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Ciclo de Cobrança
          </CardTitle>
          <CardDescription>Informações baseadas no histórico de pagamentos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Carregando...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !billingInfo) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Ciclo de Cobrança
          </CardTitle>
          <CardDescription>Informações baseadas no histórico de pagamentos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              {error || 'Nenhum histórico de pagamento encontrado'}
            </p>
            <Button variant="outline" onClick={loadBillingInfo}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar novamente
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const status = getBillingStatus();
  const StatusIcon = status.icon;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Ciclo de Cobrança
          <Badge 
            variant="outline" 
            className={`ml-auto text-${status.color}-700 border-${status.color}-300`}
          >
            <StatusIcon className="h-3 w-3 mr-1" />
            {status.text}
          </Badge>
        </CardTitle>
        <CardDescription>
          Baseado no histórico real de pagamentos do Stripe
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {/* Informações do Plano */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm font-medium">Plano Atual</p>
              <p className="text-lg font-semibold">{billingInfo.planName}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Valor</p>
              <p className="text-lg font-semibold">{formatAmount(billingInfo.amountCents)}</p>
              <p className="text-xs text-muted-foreground">
                /{billingInfo.billingPeriod === 'monthly' ? 'mês' : 'ano'}
              </p>
            </div>
          </div>

          {/* Período Atual */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
              <Calendar className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-medium">Período Atual</p>
                <p className="text-sm text-muted-foreground">
                  {formatDate(billingInfo.currentPeriodStart)}
                </p>
                <p className="text-xs text-muted-foreground">até</p>
                <p className="text-sm text-muted-foreground">
                  {formatDate(billingInfo.currentPeriodEnd)}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-3 bg-muted/50 rounded-lg">
              <Clock className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-medium">Próxima Cobrança</p>
                <p className="text-sm text-muted-foreground">
                  {formatDate(billingInfo.nextBillingDate)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {billingInfo.daysUntilNextBilling > 0 
                    ? `em ${billingInfo.daysUntilNextBilling} dias`
                    : 'Vencido'
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Último Pagamento */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-900">Último Pagamento</span>
            </div>
            <p className="text-sm text-blue-700">
              {formatDate(billingInfo.lastPaymentDate)} - {formatAmount(billingInfo.amountCents)}
            </p>
          </div>

          {/* Ações */}
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={loadBillingInfo}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default BillingCycleCard;