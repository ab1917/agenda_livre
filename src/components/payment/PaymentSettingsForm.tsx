import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, AlertCircle, CreditCard, QrCode, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { supabase as supabaseClient } from '@/integrations/supabase/client';
import { safeSupabaseCall } from '../../utils/networkUtils';
import { toast } from '@/hooks/use-toast';

interface PaymentSettingsFormProps {
  professionalId: string;
  onSaved?: () => void;
}

interface MPSettings {
  id?: string;
  isActive: boolean;
  accessToken: string;
  publicKey: string;
  acceptsCreditCard: boolean;
  acceptsPix: boolean;
  acceptsCash: boolean;
  maxInstallments: number;
  requirePayment: boolean;
  chargeType: 'full' | 'deposit';
  depositPercentage: number;
}

export function PaymentSettingsForm({ professionalId, onSaved }: PaymentSettingsFormProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);

  const [settings, setSettings] = useState<MPSettings>({
    isActive: false,
    accessToken: '',
    publicKey: '',
    acceptsCreditCard: true,
    acceptsPix: true,
    acceptsCash: true,
    maxInstallments: 12,
    requirePayment: false,
    chargeType: 'full',
    depositPercentage: 50,
  });

  useEffect(() => {
    loadSettings();
  }, [professionalId]);

  const loadSettings = async () => {
    if (!professionalId) return;
    setIsLoading(true);
    try {
      const { data, error } = await safeSupabaseCall(
        () => supabaseClient
          .from('payment_settings')
          .select('*')
          .eq('professional_id', professionalId)
          .eq('provider', 'mercadopago')
          .single()
      );

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao carregar configurações:', error);
      }

      if (data) {
        setSettings({
          id: data.id,
          isActive: data.is_active ?? false,
          accessToken: data.access_token ?? '',
          publicKey: data.public_key ?? '',
          acceptsCreditCard: data.accepts_credit_card ?? true,
          acceptsPix: data.accepts_pix ?? true,
          acceptsCash: data.accepts_cash ?? true,
          maxInstallments: data.max_installments ?? 12,
          requirePayment: data.require_payment ?? false,
          chargeType: (data.charge_type as 'full' | 'deposit') ?? 'full',
          depositPercentage: data.deposit_percentage ?? 50,
        });
      }
    } catch (err) {
      console.error('Erro ao carregar configurações:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!professionalId) return;

    if (settings.isActive && !settings.accessToken.trim()) {
      toast({
        title: 'Token obrigatório',
        description: 'Insira o Access Token do Mercado Pago para ativar os pagamentos.',
        variant: 'destructive',
      });
      return;
    }

    if (settings.isActive && settings.acceptsCreditCard && !settings.publicKey.trim()) {
      toast({
        title: 'Public Key obrigatória',
        description: 'Insira a Public Key para aceitar pagamentos com cartão.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      const saveData = {
        professional_id: professionalId,
        provider: 'mercadopago',
        is_active: settings.isActive,
        access_token: settings.accessToken.trim(),
        public_key: settings.publicKey.trim(),
        accepts_credit_card: settings.acceptsCreditCard,
        accepts_pix: settings.acceptsPix,
        accepts_cash: settings.acceptsCash,
        accepts_boleto: false,
        max_installments: settings.maxInstallments,
        require_payment: settings.requirePayment,
        charge_type: settings.chargeType,
        deposit_percentage: settings.depositPercentage,
        updated_at: new Date().toISOString(),
      };

      const { data: existing } = await safeSupabaseCall(
        () => supabaseClient
          .from('payment_settings')
          .select('id')
          .eq('professional_id', professionalId)
          .eq('provider', 'mercadopago')
          .single()
      );

      if (existing) {
        await supabaseClient.from('payment_settings').update(saveData).eq('id', existing.id);
      } else {
        await supabaseClient.from('payment_settings').insert([saveData]);
      }

      toast({ title: 'Salvo', description: 'Configurações salvas com sucesso.' });
      if (onSaved) onSaved();
    } catch (err: any) {
      toast({ title: 'Erro', description: 'Não foi possível salvar.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Carregando configurações...</span>
      </div>
    );
  }

  const isConfigured = !!settings.accessToken && settings.isActive;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Pagamentos - Mercado Pago</CardTitle>
        <CardDescription>
          Insira seu Access Token do Mercado Pago. Os pagamentos cairão diretamente na sua conta.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">

        {/* Status */}
        {isConfigured ? (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700">
              Mercado Pago configurado e ativo.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-amber-200 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-700">
              Insira seu Access Token para ativar os pagamentos online.
            </AlertDescription>
          </Alert>
        )}

        {/* Access Token */}
        <div className="space-y-2">
          <Label htmlFor="mp-token">
            Access Token
            <a
              href="https://www.mercadopago.com.br/developers/panel/app"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-2 text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              <ExternalLink className="h-3 w-3" />
              Obter no painel MP
            </a>
          </Label>
          <div className="relative">
            <Input
              id="mp-token"
              type={showToken ? 'text' : 'password'}
              placeholder="APP_USR-..."
              value={settings.accessToken}
              onChange={(e) => setSettings(s => ({ ...s, accessToken: e.target.value }))}
              className="pr-10 font-mono text-sm"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={() => setShowToken(v => !v)}
            >
              {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Use o token de <strong>produção</strong> (APP_USR-...) para receber pagamentos reais.
          </p>
        </div>

        {/* Public Key */}
        <div className="space-y-2">
          <Label htmlFor="mp-pubkey">
            Public Key
          </Label>
          <Input
            id="mp-pubkey"
            type="text"
            placeholder="APP_USR-xxxxxxxx-xxxx-..."
            value={settings.publicKey}
            onChange={(e) => setSettings(s => ({ ...s, publicKey: e.target.value }))}
            className="font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground">
            Necessária para pagamentos com cartão. Encontre no mesmo painel do Access Token.
          </p>
        </div>

        {/* Ativar pagamentos */}
        <div className="flex items-center space-x-2">
          <Switch
            id="mp-active"
            checked={settings.isActive}
            onCheckedChange={(v) => setSettings(s => ({ ...s, isActive: v }))}
          />
          <Label htmlFor="mp-active">Ativar pagamentos online</Label>
        </div>

        {/* Métodos aceitos */}
        <div className="border-t pt-4 space-y-3">
          <h3 className="font-medium text-sm">Métodos aceitos</h3>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="mp-pix"
              checked={settings.acceptsPix}
              onCheckedChange={(v) => setSettings(s => ({ ...s, acceptsPix: !!v }))}
            />
            <Label htmlFor="mp-pix" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" /> PIX
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="mp-card"
              checked={settings.acceptsCreditCard}
              onCheckedChange={(v) => setSettings(s => ({ ...s, acceptsCreditCard: !!v }))}
            />
            <Label htmlFor="mp-card" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" /> Cartão de Crédito
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="mp-cash"
              checked={settings.acceptsCash}
              onCheckedChange={(v) => setSettings(s => ({ ...s, acceptsCash: !!v }))}
            />
            <Label htmlFor="mp-cash">💵 Pagamento no local</Label>
          </div>
        </div>

        {/* Parcelas */}
        <div className="space-y-2">
          <Label htmlFor="mp-installments">Máximo de parcelas</Label>
          <Input
            id="mp-installments"
            type="number"
            min={1}
            max={12}
            value={settings.maxInstallments}
            onChange={(e) => setSettings(s => ({ ...s, maxInstallments: parseInt(e.target.value) || 1 }))}
            className="w-32"
          />
        </div>

        {/* Cobrança no agendamento */}
        <div className="border-t pt-4 space-y-4">
          <h3 className="font-medium text-sm">Cobrança no agendamento</h3>

          <div className="flex items-center space-x-2">
            <Switch
              id="mp-require"
              checked={settings.requirePayment}
              onCheckedChange={(v) => setSettings(s => ({ ...s, requirePayment: v }))}
            />
            <Label htmlFor="mp-require">Exigir pagamento para agendar</Label>
          </div>
          {settings.requirePayment && (
            <p className="text-xs text-muted-foreground ml-8">
              O cliente só confirma o agendamento após efetuar o pagamento.
            </p>
          )}

          <div className="space-y-2">
            <Label className="text-sm">O que cobrar no agendamento?</Label>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mp_charge_type"
                  value="full"
                  checked={settings.chargeType === 'full'}
                  onChange={() => setSettings(s => ({ ...s, chargeType: 'full' }))}
                  className="accent-blue-600"
                />
                <span className="text-sm">Valor total do serviço</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mp_charge_type"
                  value="deposit"
                  checked={settings.chargeType === 'deposit'}
                  onChange={() => setSettings(s => ({ ...s, chargeType: 'deposit' }))}
                  className="accent-blue-600"
                />
                <span className="text-sm">Apenas um sinal (entrada)</span>
              </label>
            </div>
            {settings.chargeType === 'deposit' && (
              <div className="flex items-center gap-2 mt-2 ml-6">
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={settings.depositPercentage}
                  onChange={e => setSettings(s => ({ ...s, depositPercentage: parseInt(e.target.value) || 50 }))}
                  className="w-20 border rounded px-2 py-1 text-sm"
                />
                <span className="text-sm text-gray-600">% do valor total</span>
              </div>
            )}
          </div>
        </div>

      </CardContent>

      <CardFooter className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => window.history.back()}>Cancelar</Button>
        <Button onClick={saveSettings} disabled={isSaving}>
          {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando...</> : 'Salvar'}
        </Button>
      </CardFooter>
    </Card>
  );
}
