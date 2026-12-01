import { useState, useEffect } from 'react';
import { newPaymentService, type PaymentSettings } from '../services/newPaymentService';

export interface PublicPaymentSettings {
  isPixAvailable: boolean;
  isPagBankAvailable: boolean;
  isMercadoPagoAvailable: boolean;
  pagBankSettings: PaymentSettings | null;
  mercadoPagoSettings: PaymentSettings | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Hook para buscar configurações de pagamento em páginas públicas
 * Não requer autenticação, apenas o professionalId
 */
export const usePublicPaymentSettings = (professionalId: string) => {
  const [settings, setSettings] = useState<PaymentSettings[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (professionalId) {
      fetchPaymentSettings();
    }
  }, [professionalId]);

  const fetchPaymentSettings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('🔍 Buscando configurações de pagamento para profissional:', professionalId);
      
      const paymentSettings = await newPaymentService.getPaymentSettings(professionalId);
      
      console.log('✅ Configurações encontradas:', paymentSettings);
      
      setSettings(paymentSettings);
    } catch (err) {
      console.error('❌ Erro ao buscar configurações de pagamento:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setIsLoading(false);
    }
  };

  // Funções auxiliares
  const isProviderActive = (provider: 'pagseguro' | 'pagbank' | 'mercadopago'): boolean => {
    return settings.some(setting => 
      (setting.provider === provider || 
       (provider === 'pagseguro' && setting.provider === 'pagbank') ||
       (provider === 'pagbank' && setting.provider === 'pagseguro')) && 
      setting.is_active
    );
  };

  const getProviderSettings = (provider: 'pagseguro' | 'pagbank' | 'mercadopago'): PaymentSettings | null => {
    return settings.find(setting => 
      (setting.provider === provider || 
       (provider === 'pagseguro' && setting.provider === 'pagbank') ||
       (provider === 'pagbank' && setting.provider === 'pagseguro')) && 
      setting.is_active
    ) || null;
  };

  const getActiveProviders = (): string[] => {
    return settings
      .filter(setting => setting.is_active)
      .map(setting => setting.provider);
  };

  // Configurações específicas
  const pagBankSettings = getProviderSettings('pagbank') || getProviderSettings('pagseguro');
  const mercadoPagoSettings = getProviderSettings('mercadopago');
  
  // PIX disponível via PagBank ou Mercado Pago
  const isPixAvailable = (pagBankSettings?.accepts_pix || mercadoPagoSettings?.accepts_pix) || false;
  
  // Cartão disponível via PagBank
  const isPagBankAvailable = pagBankSettings?.accepts_credit_card || false;
  
  // Mercado Pago disponível (suporta PIX e cartão)
  const isMercadoPagoAvailable = mercadoPagoSettings?.accepts_credit_card || mercadoPagoSettings?.accepts_pix || false;

  return {
    settings,
    isLoading,
    error,
    isPixAvailable,
    isPagBankAvailable,
    isMercadoPagoAvailable,
    pagBankSettings,
    mercadoPagoSettings,
    isProviderActive,
    getProviderSettings,
    getActiveProviders,
    refetch: fetchPaymentSettings
  };
};