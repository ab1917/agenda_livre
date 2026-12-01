import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, AlertCircle, CreditCard, QrCode, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { supabase as supabaseClient } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface PagBankSettingsFormProps {
  professionalId: string;
  onSaved?: () => void;
}

interface PBSettings {
  id?: string;
  token: string;
  isActive: boolean;
  acceptsCreditCard: boolean;
  acceptsPix: boolean;
  acceptsCash: boolean;
  requirePayment: boolean;
  chargeType: 'full' | 'deposit';
  depositPercentage: number;
}

export function PagBankSettingsForm({ professionalId, onSaved }: PagBankSettingsFormProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);

  const [settings, setSettings] = useState<PBSettings>({
    token: '',
    isActive: false,
    acceptsCreditCard: true,
    acceptsPix: true,
    acceptsCash: true,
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
      const { data } = await supabaseClient
        .from('payment_settings')
        .select('*')
        .eq('professional_id', professionalId)
        .eq('provider', 'pagbank')
        .maybeSingle();

      if (data) {
        setSettings({
          id: data.id,
          token: data.access_token || '',
          isActive: data.is_active ?? false,
          acceptsCreditCard: data.accepts_credit_card ?? true,
          acceptsPix: data.accepts_pix ?? true,
          acceptsCash: data.accepts_cash ?? true,
          requirePayment: data.require_payment ?? false,
          chargeType: (data.charge_type as 'full' | 'deposit') ?? 'full',
          depositPercentage: data.deposit_percentage ?? 50,
        });
      }
    } catch (err) {
      console.error('Erro ao carregar configurações PagBank:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!professionalId) return;
    
    // Validar token
    if (!settings.token || settings.token.trim().length < 20) {
      toast({ 
        title: 'Erro', 
        description: 'Token PagBank inválido. Verifique se copiou corretamente.', 
        variant: 'destructive' 
      });
      return;
    }

    setIsSaving(true);
    try {
      const { data: existing } = await supabaseClient
        .from('payment_settings')
        .select('id')
        .eq('professional_id', professionalId)
        .eq('provider', 'pagbank')
        .maybeSingle();

      const saveData = {
        professional_id: professionalId,
        provider: 'pagbank',
        access_token: settings.token.trim(),
        is_active: settings.isActive,
        accepts_credit_card: settings.acceptsCreditCard,
        accepts_pix: settings.acceptsPix,
        accepts_cash: settings.acceptsCash,
        accepts_boleto: false,
        require_payment: settings.requirePayment,
        charge_type: settings.chargeType,
        deposit_percentage: settings.depositPercentage,
        updated_at: new Date().toISOString(),
      };

      if (existing?.id) {
        const { error } = await supabaseClient.from('payment_settings').update(saveData).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseClient.from('payment_settings').insert([saveData]);
        if (error) throw error;
      }

      toast({ title: 'Salvo', description: 'Configurações PagBank salvas com sucesso.' });
      await loadSettings();
      if (onSaved) onSaved();
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message || 'Não foi possível salvar.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Carregando...</span>
      </div>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Pagamentos via PagBank</CardTitle>
        <CardDescription>
          Configure seu token PagBank para receber pagamentos via PIX e cartão diretamente na sua conta.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">

        {/* Campo de Token */}
        <div className="space-y-4">
          <Alert className="border-blue-200 bg-blue-50">
            <AlertCircle className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-700 text-sm">
              <p className="font-medium mb-2">Como obter seu token PagBank:</p>
              <ol className="list-decimal list-inside space-y-1 text-xs">
                <li>Acesse <a href="https://minha.conta.pagbank.com.br" target="_blank" rel="noopener noreferrer" className="underline font-medium">minha.conta.pagbank.com.br</a></li>
                <li>Vá em Configurações → Integrações → Token</li>
                <li>Copie o token e cole abaixo</li>
              </ol>
              <a 
                href="https://minha.conta.pagbank.com.br" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
              >
                Acessar PagBank <ExternalLink className="h-3 w-3" />
              </a>
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="pagbank-token">Token PagBank</Label>
            <div className="relative">
              <Input
                id="pagbank-token"
                type={showToken ? 'text' : 'password'}
                value={settings.token}
                onChange={(e) => setSettings(s => ({ ...s, token: e.target.value }))}
                placeholder="Cole seu token aqui..."
                className="pr-10 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {settings.token && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Token configurado
              </p>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Não tem conta? <a href="https://pagbank.vc/indica-conta-50f25790e" target="_blank" rel="noopener noreferrer" className="text-primary underline">Crie gratuitamente</a>
          </p>
        </div>

        {/* Ativar pagamentos (só mostra se tem token) */}
        {settings.token && (
          <>
            <div className="flex items-center space-x-2 pt-4 border-t">
              <Switch
                id="pb-active"
                checked={settings.isActive}
                onCheckedChange={(v) => setSettings(s => ({ ...s, isActive: v }))}
              />
              <Label htmlFor="pb-active">Ativar pagamentos online</Label>
            </div>

            {/* Métodos aceitos */}
            <div className="border-t pt-4 space-y-3">
              <h3 className="font-medium text-sm">Métodos aceitos</h3>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="pb-pix"
                  checked={settings.acceptsPix}
                  onCheckedChange={(v) => setSettings(s => ({ ...s, acceptsPix: !!v }))}
                />
                <Label htmlFor="pb-pix" className="flex items-center gap-2">
                  <QrCode className="h-4 w-4" /> PIX
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="pb-card"
                  checked={settings.acceptsCreditCard}
                  onCheckedChange={(v) => setSettings(s => ({ ...s, acceptsCreditCard: !!v }))}
                />
                <Label htmlFor="pb-card" className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" /> Cartão de Crédito
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="pb-cash"
                  checked={settings.acceptsCash}
                  onCheckedChange={(v) => setSettings(s => ({ ...s, acceptsCash: !!v }))}
                />
                <Label htmlFor="pb-cash">💵 Pagamento no local</Label>
              </div>
            </div>

            {/* Cobrança no agendamento */}
            <div className="border-t pt-4 space-y-4">
              <h3 className="font-medium text-sm">Cobrança no agendamento</h3>

              <div className="flex items-center space-x-2">
                <Switch
                  id="pb-require"
                  checked={settings.requirePayment}
                  onCheckedChange={(v) => setSettings(s => ({ ...s, requirePayment: v }))}
                />
                <Label htmlFor="pb-require">Exigir pagamento para agendar</Label>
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
                      name="charge_type"
                      value="full"
                      checked={settings.chargeType === 'full'}
                      onChange={() => setSettings(s => ({ ...s, chargeType: 'full' }))}
                      className="accent-green-600"
                    />
                    <span className="text-sm">Valor total do serviço</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="charge_type"
                      value="deposit"
                      checked={settings.chargeType === 'deposit'}
                      onChange={() => setSettings(s => ({ ...s, chargeType: 'deposit' }))}
                      className="accent-green-600"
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
          </>
        )}

      </CardContent>

      <CardFooter className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => window.history.back()}>Cancelar</Button>
        <Button onClick={saveSettings} disabled={isSaving || !settings.token}>
          {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Salvando...</> : 'Salvar'}
        </Button>
      </CardFooter>
    </Card>
  );
}
