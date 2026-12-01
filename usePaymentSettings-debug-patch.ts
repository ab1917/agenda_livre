/**
 * PATCH TEMPORÁRIO PARA DEBUG DO usePaymentSettings
 * 
 * Este arquivo contém uma versão modificada do hook usePaymentSettings
 * com logs de debug extensivos para identificar o problema de autenticação.
 * 
 * COMO USAR:
 * 1. Faça backup do arquivo original: src/hooks/usePaymentSettings.ts
 * 2. Substitua o conteúdo pelo código abaixo
 * 3. Teste o salvamento das configurações
 * 4. Verifique os logs no DevTools do navegador
 * 5. Restaure o arquivo original após o debug
 */

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from '@/hooks/use-toast';

export interface PaymentSetting {
  id: string;
  professional_id: string;
  provider: 'mercadopago' | 'pagseguro' | 'stripe';
  access_token: string;
  public_key?: string;
  webhook_url?: string;
  webhook_secret?: string;
  is_active: boolean;
  max_installments?: number;
  accepts_credit_card?: boolean;
  accepts_pix?: boolean;
  accepts_boleto?: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaymentSettingInput {
  provider: 'mercadopago' | 'pagseguro' | 'stripe';
  access_token: string;
  public_key?: string;
  webhook_url?: string;
  webhook_secret?: string;
  is_active: boolean;
  max_installments?: number;
  accepts_credit_card?: boolean;
  accepts_pix?: boolean;
  accepts_boleto?: boolean;
}

// Função helper para logs detalhados
const debugLog = (step: string, data: any, isError = false) => {
  const timestamp = new Date().toISOString();
  const emoji = isError ? '❌' : '🔍';
  console.log(`${emoji} [${timestamp}] ${step}:`, data);
};

export const usePaymentSettings = () => {
  const [settings, setSettings] = useState<PaymentSetting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Função para verificar estado de autenticação detalhadamente
  const checkAuthState = async () => {
    debugLog('Iniciando verificação de autenticação', {});
    
    try {
      // 1. Verificar se o cliente Supabase está disponível
      debugLog('Cliente Supabase', {
        available: !!supabase,
        hasAuth: !!supabase?.auth,
        authMethods: supabase?.auth ? Object.keys(supabase.auth) : []
      });
      
      // 2. Verificar sessão
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      debugLog('Dados da sessão', {
        sessionData,
        sessionError,
        hasSession: !!sessionData?.session,
        userId: sessionData?.session?.user?.id,
        userEmail: sessionData?.session?.user?.email,
        expiresAt: sessionData?.session?.expires_at
      });
      
      if (sessionError) {
        debugLog('Erro na sessão', sessionError, true);
        throw new Error(`Erro de sessão: ${sessionError.message}`);
      }
      
      if (!sessionData?.session) {
        debugLog('Sessão não encontrada', {
          localStorage: Object.keys(localStorage).filter(k => k.includes('supabase')),
          sessionStorage: Object.keys(sessionStorage).filter(k => k.includes('supabase'))
        }, true);
        throw new Error('Nenhuma sessão ativa. Faça login novamente.');
      }
      
      // 3. Verificar usuário
      const { data: userData, error: userError } = await supabase.auth.getUser();
      debugLog('Dados do usuário', {
        userData,
        userError,
        hasUser: !!userData?.user,
        userMatches: userData?.user?.id === sessionData.session.user.id
      });
      
      if (userError) {
        debugLog('Erro do usuário', userError, true);
        throw new Error(`Erro de usuário: ${userError.message}`);
      }
      
      if (!userData?.user) {
        debugLog('Usuário não encontrado', {}, true);
        throw new Error('Usuário não autenticado');
      }
      
      return {
        session: sessionData.session,
        user: userData.user
      };
      
    } catch (error) {
      debugLog('Erro na verificação de autenticação', error, true);
      throw error;
    }
  };

  // Buscar configurações do usuário atual
  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      debugLog('Iniciando fetchSettings', {});

      const authState = await checkAuthState();
      debugLog('Estado de autenticação verificado', authState);

      // Buscar o professional_id do usuário
      debugLog('Buscando profissional', { userId: authState.user.id });
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id, name, user_id')
        .eq('user_id', authState.user.id)
        .single();

      debugLog('Resultado da busca de profissional', {
        professional,
        profError,
        hasProfessional: !!professional
      });

      if (profError) {
        debugLog('Erro ao buscar profissional', profError, true);
        throw new Error(`Profissional não encontrado: ${profError.message}`);
      }

      // Buscar configurações de pagamento
      debugLog('Buscando configurações de pagamento', { professionalId: professional.id });
      const { data, error: settingsError } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('professional_id', professional.id)
        .order('created_at', { ascending: false });

      debugLog('Resultado das configurações', {
        data,
        settingsError,
        count: data?.length || 0
      });

      if (settingsError) {
        debugLog('Erro ao buscar configurações', settingsError, true);
        throw new Error(settingsError.message);
      }

      setSettings((data || []) as PaymentSetting[]);
      debugLog('Configurações carregadas com sucesso', { count: data?.length || 0 });
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(errorMessage);
      debugLog('Erro no fetchSettings', err, true);
      console.error('Erro ao buscar configurações de pagamento:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Salvar ou atualizar configuração
  const savePaymentSettings = async (input: PaymentSettingInput) => {
    try {
      debugLog('=== INICIANDO SAVE PAYMENT SETTINGS ===', input);
      
      // Verificação robusta de autenticação
      const authState = await checkAuthState();
      debugLog('Autenticação verificada para save', authState);

      // Buscar o professional_id do usuário
      debugLog('Buscando profissional para save', { userId: authState.user.id });
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id, name, user_id')
        .eq('user_id', authState.user.id)
        .single();

      debugLog('Profissional encontrado para save', {
        professional,
        profError
      });

      if (profError) {
        debugLog('Erro ao buscar profissional no save', profError, true);
        throw new Error(`Profissional não encontrado: ${profError.message}`);
      }

      // Verificar se já existe configuração para este provedor
      const existingSetting = settings.find(s => s.provider === input.provider);
      debugLog('Configuração existente', {
        exists: !!existingSetting,
        existingSetting,
        provider: input.provider
      });

      if (existingSetting) {
        // Atualizar configuração existente
        debugLog('Atualizando configuração existente', {
          id: existingSetting.id,
          provider: input.provider
        });
        
        const updateData = {
          access_token: input.access_token,
          public_key: input.public_key,
          webhook_url: input.webhook_url,
          webhook_secret: input.webhook_secret,
          is_active: input.is_active,
          max_installments: input.max_installments,
          accepts_credit_card: input.accepts_credit_card,
          accepts_pix: input.accepts_pix,
          accepts_boleto: input.accepts_boleto,
          updated_at: new Date().toISOString()
        };
        
        debugLog('Dados para update', updateData);
        
        const { error: updateError } = await supabase
          .from('payment_settings')
          .update(updateData)
          .eq('id', existingSetting.id);

        debugLog('Resultado do update', { updateError });

        if (updateError) {
          debugLog('Erro no update', updateError, true);
          throw new Error(updateError.message);
        }

        toast({
          title: "Configuração atualizada!",
          description: `Configurações do ${input.provider} foram atualizadas com sucesso.`,
        });
      } else {
        // Criar nova configuração
        debugLog('Criando nova configuração', {
          professionalId: professional.id,
          provider: input.provider
        });
        
        const insertData = {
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
          accepts_boleto: input.accepts_boleto ?? true
        };
        
        debugLog('Dados para insert', insertData);
        
        const { error: insertError } = await supabase
          .from('payment_settings')
          .insert(insertData);

        debugLog('Resultado do insert', { insertError });

        if (insertError) {
          debugLog('Erro no insert', insertError, true);
          throw new Error(insertError.message);
        }

        toast({
          title: "Configuração salva!",
          description: `Configurações do ${input.provider} foram salvas com sucesso.`,
        });
      }

      // Recarregar configurações
      debugLog('Recarregando configurações após save', {});
      await fetchSettings();
      debugLog('=== SAVE PAYMENT SETTINGS CONCLUÍDO ===', {});
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      debugLog('Erro no savePaymentSettings', err, true);
      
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
      debugLog('Toggle payment provider', { settingId, isActive });
      
      // Verificar autenticação
      await checkAuthState();
      
      // Se estiver ativando, desativar todos os outros primeiro
      if (isActive) {
        const { error: deactivateError } = await supabase
          .from('payment_settings')
          .update({ is_active: false })
          .neq('id', settingId);

        if (deactivateError) {
          throw new Error(deactivateError.message);
        }
      }

      // Atualizar o provedor específico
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
      debugLog('Erro no toggle', err, true);
      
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
      debugLog('Delete payment setting', { settingId });
      
      // Verificar autenticação
      await checkAuthState();
      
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
      debugLog('Erro no delete', err, true);
      
      toast({
        title: "Erro ao remover",
        description: errorMessage,
        variant: "destructive"
      });
      throw err;
    }
  };

  // Obter provedor ativo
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
        id: 'pagseguro',
        name: 'PagSeguro',
        configured: isProviderConfigured('pagseguro'),
        active: isProviderActive('pagseguro')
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
    debugLog('useEffect - carregando configurações iniciais', {});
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
    getProviderSettings,
    isProviderConfigured,
    isProviderActive,
    getAvailableProviders
  };
};