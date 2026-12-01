import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  CreditCard, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  RefreshCw,
  Settings,
  Crown,
  Clock,
  Shield
} from 'lucide-react';

interface Subscription {
  id: string;
  plan_id: string;
  plan_code: string;
  plan_name: string;
  status: 'active' | 'past_due' | 'canceled' | 'incomplete' | 'trialing';
  billing_period: 'monthly' | 'yearly';
  current_period_start: string;
  current_period_end: string;
  next_billing_date: string | null;
  auto_renewal: boolean;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  grace_period_end: string | null;
  failed_payment_count: number;
  stripe_subscription_id: string | null;
  created_at: string;
}

interface SubscriptionManagerProps {
  userId?: string;
  onSubscriptionChange?: () => void;
}

const SubscriptionManager: React.FC<SubscriptionManagerProps> = ({ 
  userId, 
  onSubscriptionChange 
}) => {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showReactivateDialog, setShowReactivateDialog] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const targetUserId = userId || user?.id;

  const fetchSubscription = async () => {
    if (!targetUserId) return;

    try {
      setLoading(true);
      
      // Timeout para evitar loading infinito
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout ao carregar assinatura')), 15000)
      );
      
      const dataPromise = supabase
        .from('subscriptions')
        .select(`
          *,
          plans!inner(
            code,
            name
          )
        `)
        .eq('user_id', targetUserId)
        .neq('status', 'canceled')
        .single();

      const { data, error } = await Promise.race([dataPromise, timeoutPromise]) as any;

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao buscar assinatura:', error);
        toast({
          title: "Erro",
          description: "Não foi possível carregar informações da assinatura.",
          variant: "destructive",
        });
        return;
      }

      if (data) {
        setSubscription({
          ...data,
          plan_code: data.plans.code,
          plan_name: data.plans.name
        });
      } else {
        setSubscription(null);
      }
    } catch (error) {
      console.error('Erro ao buscar assinatura:', error);
      toast({
        title: "Erro",
        description: error instanceof Error && error.message.includes('Timeout') 
          ? "Tempo limite excedido ao carregar assinatura. Tente novamente."
          : "Erro inesperado ao carregar assinatura.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
  }, [targetUserId]);

  const handleCancelSubscription = async (cancelImmediately: boolean = false) => {
    if (!subscription) return;

    try {
      setActionLoading(true);
      
      const { data, error } = await supabase.rpc('cancel_subscription', {
        p_subscription_id: subscription.id,
        p_cancel_immediately: cancelImmediately,
        p_reason: cancelImmediately ? 'User requested immediate cancellation' : 'User requested cancellation at period end'
      });

      if (error) {
        console.error('Erro ao cancelar assinatura:', error);
        toast({
          title: "Erro",
          description: "Não foi possível cancelar a assinatura. Tente novamente.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Assinatura Cancelada",
        description: cancelImmediately 
          ? "Sua assinatura foi cancelada imediatamente."
          : "Sua assinatura será cancelada no final do período atual.",
      });

      setShowCancelDialog(false);
      await fetchSubscription();
      onSubscriptionChange?.();
    } catch (error) {
      console.error('Erro ao cancelar assinatura:', error);
      toast({
        title: "Erro",
        description: "Erro inesperado ao cancelar assinatura.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivateSubscription = async () => {
    if (!subscription) return;

    try {
      setActionLoading(true);
      
      const { data, error } = await supabase.rpc('reactivate_subscription', {
        p_subscription_id: subscription.id
      });

      if (error) {
        console.error('Erro ao reativar assinatura:', error);
        toast({
          title: "Erro",
          description: "Não foi possível reativar a assinatura. Tente novamente.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Assinatura Reativada",
        description: "Sua assinatura foi reativada com sucesso.",
      });

      setShowReactivateDialog(false);
      await fetchSubscription();
      onSubscriptionChange?.();
    } catch (error) {
      console.error('Erro ao reativar assinatura:', error);
      toast({
        title: "Erro",
        description: "Erro inesperado ao reativar assinatura.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string, cancelAtPeriodEnd: boolean) => {
    if (cancelAtPeriodEnd) {
      return (
        <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-200">
          <Clock className="w-3 h-3 mr-1" />
          Cancelando
        </Badge>
      );
    }

    const statusConfig = {
      active: { 
        variant: 'default' as const, 
        icon: CheckCircle, 
        label: 'Ativa', 
        className: 'bg-green-100 text-green-800 border-green-200' 
      },
      past_due: { 
        variant: 'destructive' as const, 
        icon: AlertTriangle, 
        label: 'Vencida', 
        className: 'bg-red-100 text-red-800 border-red-200' 
      },
      trialing: { 
        variant: 'secondary' as const, 
        icon: Crown, 
        label: 'Teste', 
        className: 'bg-blue-100 text-blue-800 border-blue-200' 
      },
      incomplete: { 
        variant: 'outline' as const, 
        icon: XCircle, 
        label: 'Incompleta', 
        className: 'bg-gray-100 text-gray-800 border-gray-200' 
      }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.incomplete;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className={config.className}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const formatPlanName = (planName: string, billingPeriod: string) => {
    const periodNames = {
      monthly: 'Mensal',
      yearly: 'Anual'
    };
    
    const periodName = periodNames[billingPeriod as keyof typeof periodNames] || billingPeriod;
    return `${planName} (${periodName})`;
  };

  const isInGracePeriod = subscription?.grace_period_end && 
    new Date(subscription.grace_period_end) > new Date();

  const gracePeriodDays = subscription?.grace_period_end 
    ? Math.ceil((new Date(subscription.grace_period_end).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Gerenciar Assinatura
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin mr-2" />
            <span>Carregando assinatura...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Gerenciar Assinatura
          </CardTitle>
          <CardDescription>
            Você não possui uma assinatura ativa
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Crown className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhuma assinatura ativa
            </h3>
            <p className="text-gray-500 mb-4">
              Assine um plano para acessar recursos premium.
            </p>
            <Button onClick={() => window.location.href = '/pricing'}>
              Ver Planos
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Gerenciar Assinatura
            </CardTitle>
            <CardDescription>
              Controle sua assinatura e pagamentos
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSubscription}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status da Assinatura */}
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            <Crown className="w-6 h-6 text-blue-600" />
            <div>
              <h3 className="font-medium text-gray-900">
                {formatPlanName(subscription.plan_name, subscription.billing_period)}
              </h3>
              <p className="text-sm text-gray-500">
                Ativa desde {format(new Date(subscription.created_at), 'dd/MM/yyyy', { locale: ptBR })}
              </p>
            </div>
          </div>
          {getStatusBadge(subscription.status, subscription.cancel_at_period_end)}
        </div>

        {/* Alertas */}
        {subscription.status === 'past_due' && (
          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>Pagamento em atraso!</strong> 
              {subscription.failed_payment_count > 0 && (
                <span> Tentativas falhadas: {subscription.failed_payment_count}</span>
              )}
              {isInGracePeriod && (
                <span> Você tem {gracePeriodDays} dias para regularizar o pagamento.</span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {subscription.cancel_at_period_end && (
          <Alert className="border-orange-200 bg-orange-50">
            <Clock className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>Assinatura será cancelada</strong> em {format(new Date(subscription.current_period_end), 'dd/MM/yyyy', { locale: ptBR })}.
              Você pode reativar a qualquer momento antes desta data.
            </AlertDescription>
          </Alert>
        )}

        {/* Informações do Período */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Período Atual</span>
            </div>
            <p className="text-sm text-gray-600">
              {format(new Date(subscription.current_period_start), 'dd/MM/yyyy', { locale: ptBR })} - {format(new Date(subscription.current_period_end), 'dd/MM/yyyy', { locale: ptBR })}
            </p>
          </div>
          
          {subscription.next_billing_date && (
            <div className="p-4 border rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Próxima Cobrança</span>
              </div>
              <p className="text-sm text-gray-600">
                {format(new Date(subscription.next_billing_date), 'dd/MM/yyyy', { locale: ptBR })}
              </p>
            </div>
          )}
        </div>

        <Separator />

        {/* Ações */}
        <div className="flex flex-col sm:flex-row gap-3">
          {subscription.cancel_at_period_end ? (
            <Dialog open={showReactivateDialog} onOpenChange={setShowReactivateDialog}>
              <DialogTrigger asChild>
                <Button variant="default" className="flex-1">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Reativar Assinatura
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reativar Assinatura</DialogTitle>
                  <DialogDescription>
                    Tem certeza que deseja reativar sua assinatura? Ela continuará sendo cobrada normalmente.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setShowReactivateDialog(false)}
                    disabled={actionLoading}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleReactivateSubscription}
                    disabled={actionLoading}
                  >
                    {actionLoading && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                    Reativar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : (
            <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="flex-1">
                  <XCircle className="w-4 h-4 mr-2" />
                  Cancelar Assinatura
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Cancelar Assinatura</DialogTitle>
                  <DialogDescription>
                    Como você gostaria de cancelar sua assinatura?
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Alert>
                    <Shield className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Cancelar no final do período:</strong> Você continuará tendo acesso até {format(new Date(subscription.current_period_end), 'dd/MM/yyyy', { locale: ptBR })}.
                    </AlertDescription>
                  </Alert>
                  <Alert className="border-red-200 bg-red-50">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-800">
                      <strong>Cancelar imediatamente:</strong> Você perderá o acesso agora e não haverá reembolso.
                    </AlertDescription>
                  </Alert>
                </div>
                <DialogFooter className="flex-col sm:flex-row gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowCancelDialog(false)}
                    disabled={actionLoading}
                    className="w-full sm:w-auto"
                  >
                    Manter Assinatura
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleCancelSubscription(false)}
                    disabled={actionLoading}
                    className="w-full sm:w-auto"
                  >
                    {actionLoading && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                    Cancelar no Final do Período
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleCancelSubscription(true)}
                    disabled={actionLoading}
                    className="w-full sm:w-auto"
                  >
                    {actionLoading && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                    Cancelar Imediatamente
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
          
          <Button 
            variant="outline" 
            onClick={() => window.location.href = '/pricing'}
            className="flex-1"
          >
            <Crown className="w-4 h-4 mr-2" />
            Alterar Plano
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default SubscriptionManager;