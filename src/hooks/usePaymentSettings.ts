import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface PaymentSetting {
  id: string;
  professional_id: string;
  provider: string;
  access_token: string;
  public_key?: string;
  webhook_url?: string;
  webhook_secret?: string;
  is_active: boolean;
  max_installments?: number;
  accepts_credit_card?: boolean;
  accepts_pix?: boolean;
  accepts_boleto?: boolean;
  interest_rate?: number;
  interest_free_installments?: number;
  apply_interest_from_installment?: number;
  pix_key?: string;
  pix_key_type?: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  created_at?: string;
  updated_at?: string;
}

export interface PaymentSettingInput {
  provider: string;
  access_token: string;
  public_key?: string;
  webhook_url?: string;
  webhook_secret?: string;
  is_active: boolean;
  max_installments?: number;
  accepts_credit_card?: boolean;
  accepts_pix?: boolean;
  accepts_boleto?: boolean;
  interest_rate?: number;
  interest_free_installments?: number;
  apply_interest_from_installment?: number;
  pix_key?: string;
  pix_key_type?: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
}

export const usePaymentSettings = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<PaymentSetting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Buscar configurações do usuário atual
  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Verificar usuário do contexto primeiro
      let currentUserId = user?.id;
      
      // Se não há usuário no contexto, tentar obter da sessão diretamente
      if (!currentUserId) {
        console.log('🔍 Usuário não encontrado no contexto, verificando sessão...');
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError || !sessionData.session?.user) {
          throw new Error('Usuário não autenticado');
        }
        
        currentUserId = sessionData.session.user.id;
        console.log('✅ Usuário obtido da sessão:', currentUserId);
      }

      // Buscar o professional_id do usuário
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', currentUserId)
        .single();

      if (profError) {
        throw new Error('Profissional não encontrado');
      }

      // Buscar configurações de pagamento
      const { data, error: settingsError } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('professional_id', professional.id)
        .order('created_at', { ascending: false });

      if (settingsError) {
        throw new Error(settingsError.message);
      }

      setSettings((data || []) as PaymentSetting[]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(errorMessage);
      console.error('Erro ao buscar configurações de pagamento:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Salvar ou atualizar configuração
  const savePaymentSettings = async (input: PaymentSettingInput) => {
    try {
      console.log('🔍 Iniciando savePaymentSettings...');
      console.log('🔍 Supabase client:', supabase);
      console.log('🔍 User from context:', user);
      
      // Verificar usuário do contexto primeiro
      let currentUserId = user?.id;
      
      // Se não há usuário no contexto, tentar obter da sessão diretamente
      if (!currentUserId) {
        console.log('🔍 Usuário não encontrado no contexto, verificando sessão...');
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('❌ Erro ao obter sessão:', sessionError);
          throw new Error(`Erro de sessão: ${sessionError.message}`);
        }
        
        if (!sessionData.session?.user) {
          console.error('❌ Nenhuma sessão ativa encontrada');
          throw new Error('Usuário não autenticado. Faça login novamente.');
        }
        
        currentUserId = sessionData.session.user.id;
        console.log('✅ Usuário obtido da sessão:', currentUserId);
      } else {
        console.log('✅ Usuário obtido do contexto:', currentUserId);
      }
      
      // Verificar se a sessão está ativa
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        console.log('🔄 Tentando recuperar sessão via refresh...');
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        
        if (refreshError || !refreshData.session) {
          console.error('❌ Erro ao fazer refresh da sessão:', refreshError);
          throw new Error('Sessão expirada. Faça login novamente.');
        }
        
        console.log('✅ Sessão recuperada via refresh');
      }

      // Buscar o professional_id do usuário
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', currentUserId)
        .single();

      if (profError) {
        throw new Error('Profissional não encontrado');
      }

      // Verificar se já existe configuração para este provedor
      const existingSetting = settings.find(s => s.provider === input.provider);

      if (existingSetting) {
        // Atualizar configuração existente
        const { error: updateError } = await supabase
          .from('payment_settings')
          .update({
            access_token: input.access_token,
            public_key: input.public_key,
            webhook_url: input.webhook_url,
            webhook_secret: input.webhook_secret,
            is_active: input.is_active,
            max_installments: input.max_installments,
            accepts_credit_card: input.accepts_credit_card,
            accepts_pix: input.accepts_pix,
            accepts_boleto: input.accepts_boleto,
            interest_rate: input.interest_rate,
            interest_free_installments: input.interest_free_installments,
            apply_interest_from_installment: input.apply_interest_from_installment,
            pix_key: input.pix_key,
            pix_key_type: input.pix_key_type,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingSetting.id);

        if (updateError) {
          throw new Error(updateError.message);
        }

        toast({
          title: "Configuração atualizada!",
          description: `Configurações do ${input.provider} foram atualizadas com sucesso.`,
        });
      } else {
        // Criar nova configuração
        const { error: insertError } = await supabase
          .from('payment_settings')
          .insert({
            professional_id: professional.id,
            provider: input.provider,
            access_token: input.access_token,
            public_key: input.public_key,
            webhook_url: input.webhook_url,
            webhook_secret: input.webhook_secret,
            is_active: input.is_active,
            max_installments: input.max_installments || 12,
            accepts_credit_card: input.accepts_credit_card ?? true,
            accepts_pix: input.accepts_pix ?? true,
            accepts_boleto: input.accepts_boleto ?? true,
            interest_rate: input.interest_rate ?? (input.provider === 'pagbank' ? 2.99 : 0.00),
            interest_free_installments: input.interest_free_installments ?? 1,
            apply_interest_from_installment: input.apply_interest_from_installment ?? 2,
            pix_key: input.pix_key,
            pix_key_type: input.pix_key_type
          });

        if (insertError) {
          throw new Error(insertError.message);
        }

        toast({
          title: "Configuração salva!",
          description: `Configurações do ${input.provider} foram salvas com sucesso.`,
        });
      }

      // Recarregar configurações
      await fetchSettings();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      toast({
        title: "Erro ao salvar",
        description: errorMessage,
        variant: "destructive"
      });
      throw err;
    }
  };

  // Ativar/desativar provedor
  const togglePaymentProvider = async (settingId: string, isActive: boolean) => {
    try {
      // Atualizar o provedor específico (permitindo múltiplos ativos)
      const { error: updateError } = await supabase
        .from('payment_settings')
        .update({ 
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', settingId);

      if (updateError) {
        throw new Error(updateError.message);
      }

      const setting = settings.find(s => s.id === settingId);
      const providerName = setting?.provider || 'provedor';

      toast({
        title: isActive ? "Provedor ativado!" : "Provedor desativado!",
        description: `${providerName} foi ${isActive ? 'ativado' : 'desativado'} com sucesso.`,
      });

      // Recarregar configurações
      await fetchSettings();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      toast({
        title: "Erro ao alterar provedor",
        description: errorMessage,
        variant: "destructive"
      });
      throw err;
    }
  };

  // Deletar configuração
  const deletePaymentSetting = async (settingId: string) => {
    try {
      const { error } = await supabase
        .from('payment_settings')
        .delete()
        .eq('id', settingId);

      if (error) {
        throw new Error(error.message);
      }

      toast({
        title: "Configuração removida!",
        description: "A configuração de pagamento foi removida com sucesso.",
      });

      // Recarregar configurações
      await fetchSettings();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      toast({
        title: "Erro ao remover",
        description: errorMessage,
        variant: "destructive"
      });
      throw err;
    }
  };

  // Obter provedores ativos
  const getActiveProviders = (): PaymentSetting[] => {
    return settings.filter(setting => setting.is_active);
  };

  // Obter provedor ativo (mantido para compatibilidade)
  const getActiveProvider = (): PaymentSetting | null => {
    return settings.find(setting => setting.is_active) || null;
  };

  // Obter configuração por provedor
  const getProviderSettings = (provider: string): PaymentSetting | null => {
    return settings.find(setting => setting.provider === provider) || null;
  };

  // Verificar se um provedor está configurado
  const isProviderConfigured = (provider: string): boolean => {
    const setting = getProviderSettings(provider);
    return !!(setting && setting.access_token);
  };

  // Verificar se um provedor está ativo
  const isProviderActive = (provider: string): boolean => {
    const setting = getProviderSettings(provider);
    return !!(setting && setting.is_active);
  };

  // Obter lista de provedores disponíveis
  const getAvailableProviders = () => {
    return [
      {
        id: 'mercadopago',
        name: 'Mercado Pago',
        configured: isProviderConfigured('mercadopago'),
        active: isProviderActive('mercadopago')
      },
      {
        id: 'pagbank',
        name: 'PagBank',
        configured: isProviderConfigured('pagbank'),
        active: isProviderActive('pagbank')
      },
      {
        id: 'stripe',
        name: 'Stripe',
        configured: isProviderConfigured('stripe'),
        active: isProviderActive('stripe')
      }
    ];
  };

  // Carregar configurações na inicialização
  useEffect(() => {
    fetchSettings();
  }, []);

  return {
    settings,
    isLoading,
    error,
    fetchSettings,
    savePaymentSettings,
    togglePaymentProvider,
    deletePaymentSetting,
    getActiveProvider,
    getActiveProviders,
    getProviderSettings,
    isProviderConfigured,
    isProviderActive,
    getAvailableProviders
  };
};
