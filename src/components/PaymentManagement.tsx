import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CreditCard, 
  Settings, 
  History, 
  DollarSign, 
  CheckCircle, 
  XCircle, 
  Clock,
  AlertCircle
} from 'lucide-react';
import { PaymentSettings } from './PaymentSettings';
import { PaymentProcessor } from './PaymentProcessor';
import { usePaymentSettings } from '@/hooks/usePaymentSettings';
import { newPaymentService } from '@/services/newPaymentService';
import { useToast } from '@/hooks/use-toast';

interface PaymentHistoryItem {
  id: string;
  provider_payment_id: string;
  provider: string;
  amount: number;
  status: string;
  description: string;
  client_name: string;
  client_email: string;
  created_at: string;
  updated_at: string;
}

export function PaymentManagement() {
  const [activeTab, setActiveTab] = useState('settings');
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const { toast } = useToast();
  
  const {
    settings,
    loading,
    saveSettings,
    toggleProvider,
    deleteSettings,
    getActiveProvider,
    isConfigured
  } = usePaymentSettings();

  const activeProvider = getActiveProvider();

  // Carregar histórico de pagamentos
  const loadPaymentHistory = async () => {
    if (!activeProvider) return;
    
    setLoadingHistory(true);
    try {
      // TODO: Implementar getPaymentHistory no newPaymentService
      // const history = await newPaymentService.getPaymentHistory(activeProvider.professional_id);
      const history = []; // Temporário até implementar o método
      setPaymentHistory(history);
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar histórico de pagamentos",
        variant: "destructive",
      });
    } finally {
      setLoadingHistory(false);
    }
  };

  // Renderizar status do pagamento
  const renderPaymentStatus = (status: string) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'Pendente' },
      paid: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Pago' },
      failed: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Falhou' },
      cancelled: { color: 'bg-gray-100 text-gray-800', icon: XCircle, label: 'Cancelado' },
      refunded: { color: 'bg-blue-100 text-blue-800', icon: AlertCircle, label: 'Reembolsado' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge className={config.color}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  // Renderizar provedor
  const renderProvider = (provider: string) => {
    const providerConfig = {
      mercadopago: { color: 'bg-blue-100 text-blue-800', label: 'Mercado Pago' },
      pagseguro: { color: 'bg-orange-100 text-orange-800', label: 'PagSeguro' },
      stripe: { color: 'bg-purple-100 text-purple-800', label: 'Stripe' }
    };

    const config = providerConfig[provider as keyof typeof providerConfig];
    if (!config) return <Badge variant="outline">{provider}</Badge>;

    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    );
  };

  // Formatar valor monetário
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount / 100); // Assumindo que o valor está em centavos
  };

  // Formatar data
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR');
  };

  React.useEffect(() => {
    if (activeTab === 'history') {
      loadPaymentHistory();
    }
  }, [activeTab, activeProvider]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2">Carregando configurações...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status das configurações */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Gerenciamento de Pagamentos
          </CardTitle>
          <CardDescription>
            Configure provedores de pagamento e processe transações
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Status:</span>
              {isConfigured() ? (
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Configurado
                </Badge>
              ) : (
                <Badge className="bg-yellow-100 text-yellow-800">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Não configurado
                </Badge>
              )}
            </div>
            
            {activeProvider && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Provedor ativo:</span>
                {renderProvider(activeProvider.provider)}
              </div>
            )}
          </div>

          {!isConfigured() && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Configure pelo menos um provedor de pagamento para começar a processar transações.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Tabs principais */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Configurações
          </TabsTrigger>
          <TabsTrigger value="process" className="flex items-center gap-2" disabled={!isConfigured()}>
            <CreditCard className="w-4 h-4" />
            Processar Pagamento
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2" disabled={!isConfigured()}>
            <History className="w-4 h-4" />
            Histórico
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-4">
          <PaymentSettings />
        </TabsContent>

        <TabsContent value="process" className="space-y-4">
          {isConfigured() ? (
            <PaymentProcessor />
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <AlertCircle className="w-12 h-12 mx-auto text-yellow-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2">Configuração necessária</h3>
                <p className="text-gray-600 mb-4">
                  Configure pelo menos um provedor de pagamento para processar transações.
                </p>
                <Button onClick={() => setActiveTab('settings')}>
                  Ir para Configurações
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Histórico de Pagamentos</CardTitle>
                <CardDescription>
                  Últimas transações processadas
                </CardDescription>
              </div>
              <Button 
                onClick={loadPaymentHistory} 
                disabled={loadingHistory}
                variant="outline"
                size="sm"
              >
                {loadingHistory ? 'Carregando...' : 'Atualizar'}
              </Button>
            </CardHeader>
            <CardContent>
              {loadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <span className="ml-2">Carregando histórico...</span>
                </div>
              ) : paymentHistory.length === 0 ? (
                <div className="text-center py-8">
                  <History className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Nenhum pagamento encontrado</h3>
                  <p className="text-gray-600">
                    Quando você processar pagamentos, eles aparecerão aqui.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {paymentHistory.map((payment) => (
                    <div key={payment.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="font-semibold">{payment.client_name}</p>
                            <p className="text-sm text-gray-600">{payment.description}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{formatCurrency(payment.amount)}</p>
                          <p className="text-sm text-gray-600">ID: {payment.provider_payment_id}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {renderProvider(payment.provider)}
                          {renderPaymentStatus(payment.status)}
                        </div>
                        <div className="text-sm text-gray-600">
                          {formatDate(payment.created_at)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
