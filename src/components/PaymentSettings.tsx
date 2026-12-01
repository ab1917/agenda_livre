
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { CreditCard, Settings, CheckCircle, AlertCircle, Banknote } from 'lucide-react';
import { usePaymentSettings } from '@/hooks/usePaymentSettings';
import { useProfessional } from '@/hooks/useProfessional';
import { toast } from '@/hooks/use-toast';

const PaymentSettings = () => {
  const { 
    settings, 
    isLoading, 
    savePaymentSettings, 
    togglePaymentProvider,
    getActiveProvider 
  } = usePaymentSettings();
  
  const { professional } = useProfessional();

  const [formData, setFormData] = useState({
    mercadopago: {
      access_token: '',
      public_key: '',
      webhook_url: '',
      is_active: false,
      max_installments: 12,
      accepts_credit_card: true,
      accepts_pix: true,
      interest_rate: 0.00,
      interest_free_installments: 1,
      apply_interest_from_installment: 2
    },
    pagbank: {
      access_token: '',
      webhook_url: '',
      is_active: false,
      max_installments: 12,
      accepts_credit_card: true,
      accepts_pix: true,
      interest_rate: 0.00,
      interest_free_installments: 1,
      apply_interest_from_installment: 2
    }
  });

  React.useEffect(() => {
    // Preencher formulário com dados existentes do Mercado Pago
    const mercadoPagoSetting = settings.find(setting => setting.provider === 'mercadopago');
    if (mercadoPagoSetting) {
      setFormData(prev => ({
        ...prev,
        mercadopago: {
          access_token: mercadoPagoSetting.access_token || '',
          public_key: mercadoPagoSetting.public_key || '',
          webhook_url: mercadoPagoSetting.webhook_url || '',
          is_active: mercadoPagoSetting.is_active,
          max_installments: mercadoPagoSetting.max_installments || 12,
          accepts_credit_card: mercadoPagoSetting.accepts_credit_card ?? true,
          accepts_pix: mercadoPagoSetting.accepts_pix ?? true,
          interest_rate: mercadoPagoSetting.interest_rate ?? 0.00,
          interest_free_installments: mercadoPagoSetting.interest_free_installments ?? 1,
          apply_interest_from_installment: mercadoPagoSetting.apply_interest_from_installment ?? 2
        }
      }));
    }

    // Preencher formulário com dados existentes do PagBank
    const pagbankSetting = settings.find(setting => setting.provider === 'pagbank');
    if (pagbankSetting) {
      setFormData(prev => ({
        ...prev,
        pagbank: {
          access_token: pagbankSetting.access_token || '',
          webhook_url: pagbankSetting.webhook_url || '',
          is_active: pagbankSetting.is_active,
          max_installments: pagbankSetting.max_installments || 12,
          accepts_credit_card: pagbankSetting.accepts_credit_card ?? true,
          accepts_pix: pagbankSetting.accepts_pix ?? true,
          interest_rate: pagbankSetting.interest_rate ?? 0.00,
          interest_free_installments: pagbankSetting.interest_free_installments ?? 1,
          apply_interest_from_installment: pagbankSetting.apply_interest_from_installment ?? 2
        }
      }));
    }
  }, [settings]);

  const handleSubmitMercadoPago = async () => {
    const data = formData.mercadopago;
    
    if (!data.access_token) {
      toast({
        title: "Erro",
        description: "Access Token é obrigatório",
        variant: "destructive"
      });
      return;
    }

    try {
      await savePaymentSettings({
        provider: 'mercadopago',
        access_token: data.access_token,
        public_key: data.public_key,
        webhook_url: data.webhook_url,
        is_active: data.is_active,
        max_installments: data.max_installments,
        accepts_credit_card: data.accepts_credit_card,
        accepts_pix: data.accepts_pix,
        interest_rate: data.interest_rate,
        interest_free_installments: data.interest_free_installments,
        apply_interest_from_installment: data.apply_interest_from_installment
      });
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const handleSubmitPagBank = async () => {
    const data = formData.pagbank;
    
    if (!data.access_token) {
      toast({
        title: "Erro",
        description: "Access Token é obrigatório",
        variant: "destructive"
      });
      return;
    }

    try {
      await savePaymentSettings({
        provider: 'pagbank',
        access_token: data.access_token,
        webhook_url: data.webhook_url,
        is_active: data.is_active,
        max_installments: data.max_installments,
        accepts_credit_card: data.accepts_credit_card,
        accepts_pix: data.accepts_pix,
        interest_rate: data.interest_rate,
        interest_free_installments: data.interest_free_installments,
        apply_interest_from_installment: data.apply_interest_from_installment
      });
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const handleToggleMercadoPago = async (isActive: boolean) => {
    const setting = settings.find(s => s.provider === 'mercadopago');
    if (!setting) return;

    await togglePaymentProvider(setting.id, isActive);
    
    setFormData(prev => ({
      ...prev,
      mercadopago: { ...prev.mercadopago, is_active: isActive }
    }));
  };

  const handleTogglePagBank = async (isActive: boolean) => {
    const setting = settings.find(s => s.provider === 'pagbank');
    if (!setting) return;

    await togglePaymentProvider(setting.id, isActive);
    
    setFormData(prev => ({
      ...prev,
      pagbank: { ...prev.pagbank, is_active: isActive }
    }));
  };

  // Função para gerar URL do webhook do Mercado Pago
  const generateMercadoPagoWebhookUrl = () => {
    if (!professional?.id) {
      toast({
        title: "Erro",
        description: "ID do profissional não encontrado. Faça login novamente.",
        variant: "destructive"
      });
      return;
    }

    // Obter a URL base do Supabase das variáveis de ambiente
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!supabaseUrl) {
      toast({
        title: "Erro",
        description: "URL do Supabase não configurada.",
        variant: "destructive"
      });
      return;
    }

    const webhookUrl = `${supabaseUrl}/functions/v1/mercadopago-webhook?professional_id=${professional.id}`;
    
    setFormData(prev => ({
      ...prev,
      mercadopago: { ...prev.mercadopago, webhook_url: webhookUrl }
    }));

    toast({
      title: "URL gerada com sucesso!",
      description: "A URL do webhook do Mercado Pago foi preenchida automaticamente."
    });
  };

  // Função para gerar URL do webhook do PagBank
  const generatePagBankWebhookUrl = () => {
    if (!professional?.id) {
      toast({
        title: "Erro",
        description: "ID do profissional não encontrado. Faça login novamente.",
        variant: "destructive"
      });
      return;
    }

    // Obter a URL base do Supabase das variáveis de ambiente
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!supabaseUrl) {
      toast({
        title: "Erro",
        description: "URL do Supabase não configurada.",
        variant: "destructive"
      });
      return;
    }

    const webhookUrl = `${supabaseUrl}/functions/v1/pagbank-webhook?professional_id=${professional.id}`;
    
    setFormData(prev => ({
      ...prev,
      pagbank: { ...prev.pagbank, webhook_url: webhookUrl }
    }));

    toast({
      title: "URL gerada com sucesso!",
      description: "A URL do webhook do PagBank foi preenchida automaticamente."
    });
  };



  const getProviderStatus = (provider: 'mercadopago' | 'pagbank') => {
    const setting = settings.find(s => s.provider === provider);
    if (!setting) return 'not_configured';
    if (setting.is_active) return 'active';
    return 'configured';
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Ativo</Badge>;
      case 'configured':
        return <Badge variant="outline"><Settings className="w-3 h-3 mr-1" />Configurado</Badge>;
      default:
        return <Badge variant="secondary"><AlertCircle className="w-3 h-3 mr-1" />Não configurado</Badge>;
    }
  };

  if (isLoading) {
    return <div className="p-6">Carregando configurações...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Configurações de Pagamento</h2>
        <p className="text-gray-600">Configure os gateways de pagamento para receber pelos seus serviços</p>
      </div>

      <Tabs defaultValue="mercadopago" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="mercadopago" className="flex items-center space-x-2">
            <CreditCard className="w-4 h-4" />
            <span>Mercado Pago</span>
            {renderStatusBadge(getProviderStatus('mercadopago'))}
          </TabsTrigger>
          <TabsTrigger value="pagbank" className="flex items-center space-x-2">
            <Banknote className="w-4 h-4" />
            <span>PagBank</span>
            {renderStatusBadge(getProviderStatus('pagbank'))}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mercadopago">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <CreditCard className="w-5 h-5" />
                <span>Configurações do Mercado Pago</span>
              </CardTitle>
              <CardDescription>
                Configure suas credenciais do Mercado Pago para gerar links de pagamento PIX e cartão de crédito
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="mp-access-token">Access Token *</Label>
                <Input
                  id="mp-access-token"
                  type="password"
                  value={formData.mercadopago.access_token}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    mercadopago: { ...prev.mercadopago, access_token: e.target.value }
                  }))}
                  placeholder="APP_USR-..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mp-public-key">Public Key</Label>
                <Input
                  id="mp-public-key"
                  value={formData.mercadopago.public_key}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    mercadopago: { ...prev.mercadopago, public_key: e.target.value }
                  }))}
                  placeholder="APP_USR-..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mp-webhook">Webhook URL</Label>
                <div className="flex space-x-2">
                  <Input
                    id="mp-webhook"
                    value={formData.mercadopago.webhook_url}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      mercadopago: { ...prev.mercadopago, webhook_url: e.target.value }
                    }))}
                    placeholder="https://seu-site.com/webhook/mercadopago"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={generateMercadoPagoWebhookUrl}
                    disabled={!professional?.id}
                    className="whitespace-nowrap"
                  >
                    Gerar URL
                  </Button>
                </div>
                {professional?.id && (
                  <p className="text-xs text-gray-500">
                    Clique em "Gerar URL" para preencher automaticamente a URL do webhook
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="mp-max-installments">Máximo de Parcelas</Label>
                  <Input
                    id="mp-max-installments"
                    type="number"
                    min="1"
                    max="24"
                    value={formData.mercadopago.max_installments}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      mercadopago: { ...prev.mercadopago, max_installments: parseInt(e.target.value) || 12 }
                    }))}
                  />
                </div>
                
                <div className="flex items-center space-x-2 pt-6">
                  <Switch
                    checked={formData.mercadopago.accepts_credit_card}
                    onCheckedChange={(checked) => setFormData(prev => ({
                      ...prev,
                      mercadopago: { ...prev.mercadopago, accepts_credit_card: checked }
                    }))}
                  />
                  <Label>Aceitar Cartão de Crédito</Label>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={formData.mercadopago.accepts_pix}
                  onCheckedChange={(checked) => setFormData(prev => ({
                    ...prev,
                    mercadopago: { ...prev.mercadopago, accepts_pix: checked }
                  }))}
                />
                <Label>Aceitar PIX</Label>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-gray-900 mb-3">Configurações de Juros</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="mp-interest-rate">Taxa de Juros (% a.m.)</Label>
                    <Input
                      id="mp-interest-rate"
                      type="number"
                      min="0"
                      max="15"
                      step="0.01"
                      value={formData.mercadopago.interest_rate}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        mercadopago: { ...prev.mercadopago, interest_rate: parseFloat(e.target.value) || 0 }
                      }))}
                      placeholder="0.00"
                    />
                    <p className="text-xs text-gray-500">Taxa mensal de juros para parcelamento</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="mp-interest-free">Parcelas sem Juros</Label>
                    <Input
                      id="mp-interest-free"
                      type="number"
                      min="1"
                      max="12"
                      value={formData.mercadopago.interest_free_installments}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        mercadopago: { ...prev.mercadopago, interest_free_installments: parseInt(e.target.value) || 1 }
                      }))}
                    />
                    <p className="text-xs text-gray-500">Quantas parcelas sem juros oferecer</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="mp-apply-from">Juros a partir da Parcela</Label>
                    <Input
                      id="mp-apply-from"
                      type="number"
                      min="2"
                      max="24"
                      value={formData.mercadopago.apply_interest_from_installment}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        mercadopago: { ...prev.mercadopago, apply_interest_from_installment: parseInt(e.target.value) || 2 }
                      }))}
                    />
                    <p className="text-xs text-gray-500">A partir de qual parcela aplicar juros</p>
                  </div>
                </div>
                <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <p className="text-sm text-yellow-800">
                    <strong>Exemplo:</strong> Com taxa de {formData.mercadopago.interest_rate}% a.m., {formData.mercadopago.interest_free_installments}x sem juros, 
                    e juros a partir da {formData.mercadopago.apply_interest_from_installment}ª parcela, 
                    um valor de R$ 100,00 ficaria: 1x R$ 100,00 | 2x R$ 50,00 | 3x R$ 35,18 (com juros)
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={formData.mercadopago.is_active}
                  onCheckedChange={(checked) => handleToggleMercadoPago(checked)}
                />
                <Label>Ativar Mercado Pago</Label>
              </div>

              <Button 
                onClick={handleSubmitMercadoPago}
                className="w-full"
                disabled={!formData.mercadopago.access_token}
              >
                Salvar Configurações do Mercado Pago
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pagbank">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Banknote className="w-5 h-5" />
                <span>Configurações do PagBank</span>
              </CardTitle>
              <CardDescription>
                Configure suas credenciais do PagBank para gerar links de pagamento PIX e cartão de crédito
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pb-access-token">Access Token *</Label>
                <Input
                  id="pb-access-token"
                  type="password"
                  value={formData.pagbank.access_token}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    pagbank: { ...prev.pagbank, access_token: e.target.value }
                  }))}
                  placeholder="Seu token de acesso do PagBank"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pb-webhook">Webhook URL</Label>
                <div className="flex space-x-2">
                  <Input
                    id="pb-webhook"
                    value={formData.pagbank.webhook_url}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      pagbank: { ...prev.pagbank, webhook_url: e.target.value }
                    }))}
                    placeholder="https://seu-site.com/webhook/pagbank"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={generatePagBankWebhookUrl}
                    disabled={!professional?.id}
                    className="whitespace-nowrap"
                  >
                    Gerar URL
                  </Button>
                </div>
                {professional?.id && (
                  <p className="text-xs text-gray-500">
                    Clique em "Gerar URL" para preencher automaticamente a URL do webhook
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pb-max-installments">Máximo de Parcelas</Label>
                  <Input
                    id="pb-max-installments"
                    type="number"
                    min="1"
                    max="24"
                    value={formData.pagbank.max_installments}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      pagbank: { ...prev.pagbank, max_installments: parseInt(e.target.value) || 12 }
                    }))}
                  />
                </div>
                
                <div className="flex items-center space-x-2 pt-6">
                  <Switch
                    checked={formData.pagbank.accepts_credit_card}
                    onCheckedChange={(checked) => setFormData(prev => ({
                      ...prev,
                      pagbank: { ...prev.pagbank, accepts_credit_card: checked }
                    }))}
                  />
                  <Label>Aceitar Cartão de Crédito</Label>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={formData.pagbank.accepts_pix}
                  onCheckedChange={(checked) => setFormData(prev => ({
                    ...prev,
                    pagbank: { ...prev.pagbank, accepts_pix: checked }
                  }))}
                />
                <Label>Aceitar PIX</Label>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-gray-900 mb-3">Configurações de Juros</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pb-interest-rate">Taxa de Juros (% a.m.)</Label>
                    <Input
                      id="pb-interest-rate"
                      type="number"
                      min="0"
                      max="15"
                      step="0.01"
                      value={formData.pagbank.interest_rate}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        pagbank: { ...prev.pagbank, interest_rate: parseFloat(e.target.value) || 0 }
                      }))}
                      placeholder="0.00"
                    />
                    <p className="text-xs text-gray-500">Taxa mensal de juros para parcelamento</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="pb-interest-free">Parcelas sem Juros</Label>
                    <Input
                      id="pb-interest-free"
                      type="number"
                      min="1"
                      max="12"
                      value={formData.pagbank.interest_free_installments}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        pagbank: { ...prev.pagbank, interest_free_installments: parseInt(e.target.value) || 1 }
                      }))}
                    />
                    <p className="text-xs text-gray-500">Quantas parcelas sem juros oferecer</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="pb-apply-from">Juros a partir da Parcela</Label>
                    <Input
                      id="pb-apply-from"
                      type="number"
                      min="2"
                      max="24"
                      value={formData.pagbank.apply_interest_from_installment}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        pagbank: { ...prev.pagbank, apply_interest_from_installment: parseInt(e.target.value) || 2 }
                      }))}
                    />
                    <p className="text-xs text-gray-500">A partir de qual parcela aplicar juros</p>
                  </div>
                </div>
                <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <p className="text-sm text-yellow-800">
                    <strong>Exemplo:</strong> Com taxa de {formData.pagbank.interest_rate}% a.m., {formData.pagbank.interest_free_installments}x sem juros, 
                    e juros a partir da {formData.pagbank.apply_interest_from_installment}ª parcela, 
                    um valor de R$ 100,00 ficaria: 1x R$ 100,00 | 2x R$ 50,00 | 3x R$ 35,18 (com juros)
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={formData.pagbank.is_active}
                  onCheckedChange={(checked) => handleTogglePagBank(checked)}
                />
                <Label>Ativar PagBank</Label>
              </div>

              <Button 
                onClick={handleSubmitPagBank}
                className="w-full"
                disabled={!formData.pagbank.access_token}
              >
                Salvar Configurações do PagBank
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900">Importante</h4>
              <p className="text-sm text-blue-700 mt-1">
                Configure suas credenciais do Mercado Pago para aceitar pagamentos PIX e cartão de crédito. 
                As credenciais são armazenadas de forma segura e apenas você tem acesso a elas. 
                Configure o número máximo de parcelas que deseja ofertar aos seus clientes.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSettings;
