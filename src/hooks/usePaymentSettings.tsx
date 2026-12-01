
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

interface PaymentSettings {
  id: string;
  professional_id: string;
  provider: 'mercadopago' | 'pagseguro' | 'pagbank';
  access_token?: string;
  public_key?: string;
  webhook_url?: string;
  is_active: boolean;
  max_installments: number;
  accepts_credit_card: boolean;
  accepts_pix?: boolean;
  interest_rate?: number;
  interest_free_installments?: number;
  apply_interest_from_installment?: number;
  created_at: string;
  updated_at: string;
}

export const usePaymentSettings = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<PaymentSettings[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchPaymentSettings();
    }
  }, [user]);

  const fetchPaymentSettings = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Primeiro buscar o profissional
      const { data: professional } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (!professional) {
        setSettings([]);
        return;
      }

      // Buscar configurações de pagamento
      const { data: paymentSettings, error } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('professional_id', professional.id);

      if (error) throw error;

      // Garantir que os dados tenham o tipo correto
      const typedSettings: PaymentSettings[] = (paymentSettings || []).map(setting => ({
        ...setting,
        provider: setting.provider as 'mercadopago' | 'pagseguro' | 'pagbank',
        max_installments: setting.max_installments || 12,
        accepts_credit_card: setting.accepts_credit_card ?? true,
        accepts_pix: setting.accepts_pix ?? false,
        interest_rate: setting.interest_rate || 0,
        interest_free_installments: setting.interest_free_installments || 1,
        apply_interest_from_installment: setting.apply_interest_from_installment || 2
      }));

      setSettings(typedSettings);
    } catch (err: any) {
      console.error('❌ Erro ao buscar configurações de pagamento:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const savePaymentSettings = async (data: {
    provider: 'mercadopago' | 'pagseguro' | 'pagbank';
    access_token: string;
    public_key?: string;
    webhook_url?: string;
    is_active: boolean;
    max_installments?: number;
    accepts_credit_card?: boolean;
    accepts_pix?: boolean;
    interest_rate?: number;
    interest_free_installments?: number;
    apply_interest_from_installment?: number;
  }) => {
    try {
      // Buscar profissional
      const { data: professional } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (!professional) {
        throw new Error('Perfil profissional não encontrado');
      }

      const settingsData = {
        professional_id: professional.id,
        ...data,
        max_installments: data.max_installments || 12,
        accepts_credit_card: data.accepts_credit_card ?? true
      };

      // Verificar se já existe configuração para este provider
      const existingSetting = settings.find(s => s.provider === data.provider);

      if (existingSetting) {
        // Atualizar configuração existente
        const { data: updatedSetting, error } = await supabase
          .from('payment_settings')
          .update(settingsData)
          .eq('id', existingSetting.id)
          .select()
          .maybeSingle();

        if (error) throw error;

        const typedUpdatedSetting: PaymentSettings = {
          ...updatedSetting,
          provider: updatedSetting.provider as 'mercadopago' | 'pagseguro' | 'pagbank',
          max_installments: updatedSetting.max_installments || 12,
          accepts_credit_card: updatedSetting.accepts_credit_card ?? true,
          accepts_pix: updatedSetting.accepts_pix ?? false,
          interest_rate: updatedSetting.interest_rate || 0,
          interest_free_installments: updatedSetting.interest_free_installments || 1,
          apply_interest_from_installment: updatedSetting.apply_interest_from_installment || 2
        };

        setSettings(settings.map(s => 
          s.id === existingSetting.id ? typedUpdatedSetting : s
        ));
      } else {
        // Criar nova configuração
        const { data: newSetting, error } = await supabase
          .from('payment_settings')
          .insert([settingsData])
          .select()
          .maybeSingle();

        if (error) throw error;

        const typedNewSetting: PaymentSettings = {
          ...newSetting,
          provider: newSetting.provider as 'mercadopago' | 'pagseguro' | 'pagbank',
          max_installments: newSetting.max_installments || 12,
          accepts_credit_card: newSetting.accepts_credit_card ?? true,
          accepts_pix: newSetting.accepts_pix ?? false,
          interest_rate: newSetting.interest_rate || 0,
          interest_free_installments: newSetting.interest_free_installments || 1,
          apply_interest_from_installment: newSetting.apply_interest_from_installment || 2
        };

        setSettings([...settings, typedNewSetting]);
      }

      toast({
        title: 'Sucesso',
        description: 'Configurações de pagamento salvas com sucesso!',
      });

      return true;
    } catch (err: any) {
      console.error('❌ Erro ao salvar configurações:', err);
      setError(err.message);
      toast({
        title: 'Erro',
        description: err.message || 'Não foi possível salvar as configurações.',
        variant: 'destructive',
      });
      throw err;
    }
  };

  const togglePaymentProvider = async (settingId: string, isActive: boolean) => {
    try {
      const { data: updatedSetting, error } = await supabase
        .from('payment_settings')
        .update({ is_active: isActive })
        .eq('id', settingId)
        .select()
        .maybeSingle();

      if (error) throw error;

      const typedUpdatedSetting: PaymentSettings = {
        ...updatedSetting,
        provider: updatedSetting.provider as 'mercadopago' | 'pagseguro' | 'pagbank',
        max_installments: updatedSetting.max_installments || 12,
        accepts_credit_card: updatedSetting.accepts_credit_card ?? true,
        accepts_pix: updatedSetting.accepts_pix ?? false,
        interest_rate: updatedSetting.interest_rate || 0,
        interest_free_installments: updatedSetting.interest_free_installments || 1,
        apply_interest_from_installment: updatedSetting.apply_interest_from_installment || 2
      };

      setSettings(settings.map(s => 
        s.id === settingId ? typedUpdatedSetting : s
      ));

      toast({
        title: 'Sucesso',
        description: `Gateway ${isActive ? 'ativado' : 'desativado'} com sucesso!`,
      });
    } catch (err: any) {
      console.error('❌ Erro ao alterar status:', err);
      toast({
        title: 'Erro',
        description: 'Não foi possível alterar o status do gateway.',
        variant: 'destructive',
      });
    }
  };

  const getActiveProvider = () => {
    return settings.find(s => s.is_active);
  };

  return {
    settings,
    isLoading,
    error,
    savePaymentSettings,
    togglePaymentProvider,
    getActiveProvider,
    refetch: fetchPaymentSettings
  };
};
