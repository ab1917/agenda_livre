/**
 * Hook para gerenciamento de configurações de lembrete
 * 
 * Este hook fornece uma interface reativa para gerenciar
 * as configurações de lembrete de um profissional.
 */

import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { reminderSettingsService } from '@/services/reminder/ReminderSettingsService';
import type {
  ReminderSettings,
  UpdateReminderSettingsRequest,
  NotificationChannel
} from '@/types/reminder.types';

// =====================================================
// TIPOS DO HOOK
// =====================================================

interface UseReminderSettingsReturn {
  // Estado
  settings: ReminderSettings | null;
  isLoading: boolean;
  error: string | null;
  
  // Ações
  loadSettings: (professionalId: string) => Promise<void>;
  updateSettings: (updates: UpdateReminderSettingsRequest) => Promise<void>;
  toggleActive: (isActive: boolean) => Promise<void>;
  resetToDefaults: () => Promise<void>;
  
  // Utilitários
  isChannelEnabled: (channel: NotificationChannel) => boolean;
  getReminderTimeText: (minutes: number) => string;
  validateSettings: (updates: UpdateReminderSettingsRequest) => string[];
}

interface UseReminderSettingsOptions {
  professionalId?: string;
  autoLoad?: boolean;
  onSettingsChange?: (settings: ReminderSettings) => void;
  onError?: (error: string) => void;
}

// =====================================================
// HOOK PRINCIPAL
// =====================================================

export function useReminderSettings(options: UseReminderSettingsOptions = {}): UseReminderSettingsReturn {
  const { professionalId, autoLoad = true, onSettingsChange, onError } = options;
  const { toast } = useToast();

  // =====================================================
  // ESTADO
  // =====================================================

  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentProfessionalId, setCurrentProfessionalId] = useState<string | null>(professionalId || null);

  // =====================================================
  // FUNÇÕES AUXILIARES
  // =====================================================

  const handleError = useCallback((err: any, message: string) => {
    const errorMessage = err?.message || message;
    setError(errorMessage);
    onError?.(errorMessage);
    toast({
      title: "Erro",
      description: errorMessage,
      variant: "destructive",
    });
  }, [toast, onError]);

  const handleSuccess = useCallback((newSettings: ReminderSettings, message: string) => {
    setSettings(newSettings);
    setError(null);
    onSettingsChange?.(newSettings);
    toast({
      title: "Sucesso",
      description: message,
      variant: "default",
    });
  }, [toast, onSettingsChange]);

  // =====================================================
  // AÇÕES PRINCIPAIS
  // =====================================================

  const loadSettings = useCallback(async (profId: string) => {
    if (!profId) {
      setError('ID do profissional é obrigatório');
      return;
    }

    setIsLoading(true);
    setError(null);
    setCurrentProfessionalId(profId);

    try {
      console.log('🔄 Carregando configurações de lembrete...');
      
      // Busca ou cria configurações padrão
      const loadedSettings = await reminderSettingsService.getOrCreateReminderSettings(profId);
      
      setSettings(loadedSettings);
      onSettingsChange?.(loadedSettings);
      
      console.log('✅ Configurações carregadas com sucesso');
    } catch (err) {
      console.error('❌ Erro ao carregar configurações:', err);
      handleError(err, 'Erro ao carregar configurações de lembrete');
    } finally {
      setIsLoading(false);
    }
  }, [handleError, onSettingsChange]);

  const updateSettings = useCallback(async (updates: UpdateReminderSettingsRequest) => {
    if (!currentProfessionalId) {
      handleError(null, 'Nenhum profissional selecionado');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log('🔄 Atualizando configurações de lembrete...');
      
      const updatedSettings = await reminderSettingsService.updateReminderSettings(
        currentProfessionalId,
        updates
      );
      
      handleSuccess(updatedSettings, 'Configurações atualizadas com sucesso');
      
      console.log('✅ Configurações atualizadas');
    } catch (err) {
      console.error('❌ Erro ao atualizar configurações:', err);
      handleError(err, 'Erro ao atualizar configurações');
    } finally {
      setIsLoading(false);
    }
  }, [currentProfessionalId, handleError, handleSuccess]);

  const toggleActive = useCallback(async (isActive: boolean) => {
    if (!currentProfessionalId) {
      handleError(null, 'Nenhum profissional selecionado');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log(`🔄 ${isActive ? 'Ativando' : 'Desativando'} lembretes...`);
      
      const updatedSettings = await reminderSettingsService.toggleReminderSettings(
        currentProfessionalId,
        isActive
      );
      
      const message = isActive ? 'Lembretes ativados' : 'Lembretes desativados';
      handleSuccess(updatedSettings, message);
      
      // Recarregar configurações para garantir sincronização
      setTimeout(() => {
        loadSettings(currentProfessionalId);
      }, 500);
      
      console.log(`✅ Lembretes ${isActive ? 'ativados' : 'desativados'}`);
    } catch (err) {
      console.error('❌ Erro ao alterar status dos lembretes:', err);
      handleError(err, 'Erro ao alterar status dos lembretes');
    } finally {
      setIsLoading(false);
    }
  }, [currentProfessionalId, handleError, handleSuccess, loadSettings]);

  const resetToDefaults = useCallback(async () => {
    if (!currentProfessionalId) {
      handleError(null, 'Nenhum profissional selecionado');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log('🔄 Restaurando configurações padrão...');
      
      // Criar novas configurações padrão
      const defaultSettings = await reminderSettingsService.createDefaultReminderSettings(
        currentProfessionalId
      );
      
      handleSuccess(defaultSettings, 'Configurações restauradas para o padrão');
      
      console.log('✅ Configurações padrão restauradas');
    } catch (err) {
      console.error('❌ Erro ao restaurar configurações padrão:', err);
      handleError(err, 'Erro ao restaurar configurações padrão');
    } finally {
      setIsLoading(false);
    }
  }, [currentProfessionalId, handleError, handleSuccess]);

  // =====================================================
  // FUNÇÕES UTILITÁRIAS
  // =====================================================

  const isChannelEnabled = useCallback((channel: NotificationChannel): boolean => {
    return settings?.notificationChannels.includes(channel) || false;
  }, [settings]);

  const getReminderTimeText = useCallback((minutes: number): string => {
    return reminderSettingsService.constructor.formatReminderTime(minutes);
  }, []);

  const validateSettings = useCallback((updates: UpdateReminderSettingsRequest): string[] => {
    const errors: string[] = [];

    try {
      // Usar o serviço para validar (isso vai lançar exceções)
      if (updates.reminderTimes) {
        // Validação básica de tempos
        if (updates.reminderTimes.length === 0) {
          errors.push('Pelo menos um tempo de lembrete deve ser configurado');
        }
        
        for (const time of updates.reminderTimes) {
          if (time < 5) {
            errors.push('Tempo mínimo de lembrete: 5 minutos');
          }
          if (time > 10080) {
            errors.push('Tempo máximo de lembrete: 7 dias');
          }
        }
      }

      if (updates.notificationChannels) {
        if (updates.notificationChannels.length === 0) {
          errors.push('Pelo menos um canal de notificação deve ser selecionado');
        }
      }

      if (updates.whatsappTemplate && updates.whatsappTemplate.length > 1000) {
        errors.push('Template WhatsApp muito longo (máximo 1000 caracteres)');
      }

      if (updates.emailTemplate && updates.emailTemplate.length > 1000) {
        errors.push('Template Email muito longo (máximo 1000 caracteres)');
      }

      if (updates.smsTemplate && updates.smsTemplate.length > 1000) {
        errors.push('Template SMS muito longo (máximo 1000 caracteres)');
      }

      if (updates.autoCancelHours !== undefined) {
        if (updates.autoCancelHours < 0) {
          errors.push('Horas de cancelamento automático não podem ser negativas');
        }
        if (updates.autoCancelHours > 48) {
          errors.push('Máximo de 48 horas para cancelamento automático');
        }
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'Erro de validação');
    }

    return errors;
  }, []);

  // =====================================================
  // EFEITOS
  // =====================================================

  // Carregamento automático
  useEffect(() => {
    if (autoLoad && professionalId && professionalId !== currentProfessionalId) {
      loadSettings(professionalId);
    }
  }, [autoLoad, professionalId, currentProfessionalId, loadSettings]);

  // Recarregar configurações quando o componente volta ao foco
  useEffect(() => {
    const handleFocus = () => {
      if (professionalId && autoLoad && !isLoading) {
        console.log('🔄 Recarregando configurações ao retornar ao foco');
        loadSettings(professionalId);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [professionalId, autoLoad, isLoading, loadSettings]);

  // =====================================================
  // RETORNO DO HOOK
  // =====================================================

  return {
    // Estado
    settings,
    isLoading,
    error,
    
    // Ações
    loadSettings,
    updateSettings,
    toggleActive,
    resetToDefaults,
    
    // Utilitários
    isChannelEnabled,
    getReminderTimeText,
    validateSettings
  };
}

// =====================================================
// HOOK SIMPLIFICADO PARA CASOS BÁSICOS
// =====================================================

export function useReminderSettingsSimple(professionalId: string) {
  const {
    settings,
    isLoading,
    error,
    loadSettings,
    updateSettings,
    toggleActive
  } = useReminderSettings({
    professionalId,
    autoLoad: true
  });

  return {
    settings,
    isLoading,
    error,
    refresh: () => loadSettings(professionalId),
    update: updateSettings,
    toggle: toggleActive
  };
}