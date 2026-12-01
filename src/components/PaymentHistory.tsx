import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { stripePaymentDataService, PaymentHistoryData } from '@/services/StripePaymentDataService';
import { 
  CreditCard, 
  Download, 
  ExternalLink, 
  Calendar,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

interface PaymentHistoryProps {
  userId?: string;
  showTitle?: boolean;
  maxItems?: number;
}

const PaymentHistory: React.FC<PaymentHistoryProps> = ({ 
  userId, 
  showTitle = true, 
  maxItems = 10 
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const effectiveUserId = userId || user?.id;

  useEffect(() => {
    if (effectiveUserId) {
      fetchPaymentHistory();
    }
  }, [effectiveUserId]);

  const fetchPaymentHistory = async () => {
    if (!effectiveUserId) return;

    try {
      setIsLoading(true);
      setError(null);

      console.log('🔍 Buscando histórico de pagamentos aprimorado para usuário:', effectiveUserId);

      const result = await stripePaymentDataService.getPaymentHistory(effectiveUserId);
      
      setPaymentHistory(result.data);

      console.log('✅ Histórico de pagamentos carregado:', {
        totalPayments: result.data.payments.length,
        totalPaid: result.data.totalPaid,
        successRate: result.data.statistics.successRate,
        source: result.source,
        quality: result.quality
      });

      // Log de correções se houver
      if (result.corrections.length > 0) {
        console.warn('⚠️ Correções aplicadas ao histórico:', result.corrections);
      }

    } catch (err) {
      console.error('❌ Erro ao carregar histórico de pagamentos:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      
      toast({
        title: "Erro ao carregar histórico",
        description: "Não foi possível carregar o histórico de pagamentos.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'succeeded':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      succeeded: 'default',
      failed: 'destructive',
      pending: 'secondary',
    } as const;

    const labels = {
      succeeded: 'Pago',
      failed: 'Falhou',
      pending: 'Pendente',
    };

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'outline'}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card>
        {showTitle && (
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Histórico de Pagamentos
            </CardTitle>
            <CardDescription>Carregando histórico de pagamentos...</CardDescription>
          </CardHeader>
        )}
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        {showTitle && (
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Histórico de Pagamentos
            </CardTitle>
            <CardDescription>Erro ao carregar dados</CardDescription>
          </CardHeader>
        )}
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <p className="text-sm text-muted-foreground text-center">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchPaymentHistory}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar novamente
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!paymentHistory || paymentHistory.payments.length === 0) {
    return (
      <Card>
        {showTitle && (
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Histórico de Pagamentos
            </CardTitle>
            <CardDescription>Nenhum pagamento encontrado</CardDescription>
          </CardHeader>
        )}
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <CreditCard className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground text-center">
              Nenhum pagamento foi registrado ainda.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const displayedPayments = paymentHistory.payments.slice(0, maxItems);

  return (
    <Card>
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Histórico de Pagamentos
          </CardTitle>
          <CardDescription>
            {paymentHistory.payments.length} pagamento{paymentHistory.payments.length !== 1 ? 's' : ''} registrado{paymentHistory.payments.length !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
      )}
      
      <CardContent className="space-y-6">
        {/* Estatísticas resumidas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <div className="text-2xl font-bold text-primary">
              {stripePaymentDataService.formatCurrency(paymentHistory.totalPaid)}
            </div>
            <div className="text-xs text-muted-foreground">Total Pago</div>
          </div>
          
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {paymentHistory.statistics.successRate.toFixed(0)}%
            </div>
            <div className="text-xs text-muted-foreground">Taxa de Sucesso</div>
          </div>
          
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {paymentHistory.statistics.totalPayments}
            </div>
            <div className="text-xs text-muted-foreground">Total de Pagamentos</div>
          </div>
          
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">
              {stripePaymentDataService.formatCurrency(paymentHistory.statistics.monthlySpend)}
            </div>
            <div className="text-xs text-muted-foreground">Últimos 30 dias</div>
          </div>
        </div>

        <Separator />

        {/* Lista de pagamentos */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Pagamentos Recentes</h4>
          
          <ScrollArea className="h-[400px]">
            <div className="space-y-3">
              {displayedPayments.map((payment, index) => (
                <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {getStatusIcon(payment.status)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium">
                          {stripePaymentDataService.formatCurrency(payment.amount_cents || 0, payment.currency)}
                        </p>
                        {getStatusBadge(payment.status)}
                      </div>
                      
                      <p className="text-xs text-muted-foreground">
                        {stripePaymentDataService.formatPaymentDate(payment.paymentDate)}
                      </p>
                      
                      {payment.plan_name && (
                        <p className="text-xs text-muted-foreground">
                          Plano: {payment.plan_name}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {payment.period_start && payment.period_end && (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Período</p>
                        <p className="text-xs font-mono">
                          {stripePaymentDataService.formatPaymentDate(payment.period_start)} - {stripePaymentDataService.formatPaymentDate(payment.period_end)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Informações do período atual */}
        {paymentHistory.currentPeriod && (
          <>
            <Separator />
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                <h4 className="text-sm font-medium text-blue-900">Período Atual</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-blue-700 font-medium">Início</p>
                  <p className="text-blue-600">
                    {stripePaymentDataService.formatPaymentDate(paymentHistory.currentPeriod.start)}
                  </p>
                </div>
                
                <div>
                  <p className="text-blue-700 font-medium">Fim</p>
                  <p className="text-blue-600">
                    {stripePaymentDataService.formatPaymentDate(paymentHistory.currentPeriod.end)}
                  </p>
                </div>
                
                <div>
                  <p className="text-blue-700 font-medium">Dias Restantes</p>
                  <p className="text-blue-600 font-bold">
                    {paymentHistory.currentPeriod.daysRemaining} dias
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Botão para atualizar */}
        <div className="flex justify-center">
          <Button variant="outline" size="sm" onClick={fetchPaymentHistory}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar Histórico
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PaymentHistory;