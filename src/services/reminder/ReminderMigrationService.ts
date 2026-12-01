/**
 * Serviço de migração para integrar configurações de lembrete
 * 
 * Este serviço permite migrar configurações do sistema WhatsApp existente
 * para o novo sistema de lembretes avançado.
 */

import { supabase } from '@/integrations/supabase/client';
import { reminderSettingsService } from './ReminderSettingsService';
import type { ReminderSettings } from '@/types/reminder.types';

// =====================================================
// TIPOS PARA MIGRAÇÃO
// =====================================================

interface LegacyWhatsAppConfig {
  id: string;
  professional_id: string;
  reminder_enabled: boolean;
  reminder_template: string;
  reminder_delay_hours: number;
  confirmation_enabled: boolean;
  confirmation_template: string;
}

interface MigrationResult {
  success: boolean;
  migratedSettings?: ReminderSettings;
  error?: string;
  warnings?: string[];
}

// =====================================================
// CLASSE DO SERVIÇO
// =====================================================

export class ReminderMigrationService {

  /**
   * Migra configurações do sistema WhatsApp legado para o novo sistema
   */
  async migrateFromWhatsAppConfig(professionalId: string): Promise<MigrationResult> {
    try {
      console.log('🔄 Iniciando migração de configurações para profissional:', professionalId);

      // 1. Buscar configurações existentes do WhatsApp
      const legacyConfig = await this.getLegacyWhatsAppConfig(professionalId);
      
      if (!legacyConfig) {
        return {
          success: false,
          error: 'Nenhuma configuração WhatsApp encontrada para migrar'
        };
      }

      // 2. Verificar se já existe configuração no novo sistema
      const existingSettings = await reminderSettingsService.getReminderSettings(professionalId);
      
      if (existingSettings) {
        console.log('⚠️ Configurações já existem no novo sistema');
        return {
          success: true,
          migratedSettings: existingSettings,
          warnings: ['Configurações já existem no novo sistema de lembretes']
        };
      }

      // 3. Converter configurações legadas para o novo formato
      const newSettings = this.convertLegacyToNewFormat(legacyConfig);

      // 4. Criar configurações no novo sistema
      const migratedSettings = await reminderSettingsService.updateReminderSettings(
        professionalId,
        newSettings
      );

      console.log('✅ Migração concluída com sucesso');

      return {
        success: true,
        migratedSettings,
        warnings: ['Configurações migradas do sistema WhatsApp legado']
      };

    } catch (error) {
      console.error('❌ Erro na migração:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido na migração'
      };
    }
  }

  /**
   * Busca configurações do sistema WhatsApp legado
   */
  private async getLegacyWhatsAppConfig(professionalId: string): Promise<LegacyWhatsAppConfig | null> {
    try {
      const { data, error } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Não encontrado
        }
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Erro ao buscar configurações WhatsApp legadas:', error);
      return null;
    }
  }

  /**
   * Converte configurações legadas para o novo formato
   */
  private convertLegacyToNewFormat(legacyConfig: LegacyWhatsAppConfig) {
    // Converter horas para minutos
    const reminderMinutes = legacyConfig.reminder_delay_hours * 60;

    return {
      isActive: legacyConfig.reminder_enabled,
      reminderTimes: [reminderMinutes], // Apenas um horário no sistema legado
      notificationChannels: ['whatsapp' as const], // Apenas WhatsApp no sistema legado
      whatsappTemplate: this.convertLegacyTemplate(legacyConfig.reminder_template),
      emailTemplate: this.getDefaultEmailTemplate(),
      smsTemplate: this.getDefaultSMSTemplate(),
      autoCancelHours: 2 // Valor padrão
    };
  }

  /**
   * Converte template legado para o novo formato
   */
  private convertLegacyTemplate(legacyTemplate: string): string {
    if (!legacyTemplate) {
      return this.getDefaultWhatsAppTemplate();
    }

    // Mapear variáveis do sistema legado para o novo
    const variableMap = {
      '{clientName}': '{clientName}',
      '{date}': '{appointmentDate}',
      '{time}': '{appointmentTime}',
      '{serviceName}': '{serviceName}',
      '{professionalName}': '{professionalName}',
      '{hoursUntil}': '{hoursUntil}'
    };

    let convertedTemplate = legacyTemplate;
    
    Object.entries(variableMap).forEach(([oldVar, newVar]) => {
      convertedTemplate = convertedTemplate.replace(new RegExp(oldVar, 'g'), newVar);
    });

    return convertedTemplate;
  }

  /**
   * Sincroniza configurações entre os dois sistemas
   */
  async syncWithLegacySystem(professionalId: string): Promise<boolean> {
    try {
      console.log('🔄 Sincronizando com sistema legado...');

      // Buscar configurações do novo sistema
      const newSettings = await reminderSettingsService.getReminderSettings(professionalId);
      
      if (!newSettings) {
        console.log('⚠️ Nenhuma configuração de lembrete encontrada');
        return true; // Nada para sincronizar
      }

      // Preparar dados para sincronização
      const primaryReminderTime = newSettings.reminderTimes[0] || 1440; // Primeiro horário ou 24h
      const reminderHours = Math.floor(primaryReminderTime / 60);
      
      const syncData = {
        professional_id: professionalId,
        reminder_enabled: newSettings.isActive && newSettings.notificationChannels.includes('whatsapp'),
        reminder_template: newSettings.whatsappTemplate,
        reminder_delay_hours: reminderHours,
        updated_at: new Date().toISOString()
      };

      // Buscar configurações legadas
      const legacyConfig = await this.getLegacyWhatsAppConfig(professionalId);
      
      if (legacyConfig) {
        // Atualizar configuração existente
        console.log('📝 Atualizando configuração WhatsApp existente');
        const { error } = await supabase
          .from('whatsapp_configs')
          .update(syncData)
          .eq('professional_id', professionalId);

        if (error) {
          console.error('Erro ao atualizar configuração legada:', error);
          return false;
        }
      } else {
        // Criar nova configuração
        console.log('🆕 Criando nova configuração WhatsApp');
        const { error } = await supabase
          .from('whatsapp_configs')
          .insert(syncData);

        if (error) {
          console.error('Erro ao criar configuração legada:', error);
          return false;
        }
      }

      console.log('✅ Sincronização concluída');
      return true;

    } catch (error) {
      console.error('❌ Erro na sincronização:', error);
      return false;
    }
  }

  /**
   * Verifica se há configurações legadas que podem ser migradas
   */
  async hasLegacyConfigToMigrate(professionalId: string): Promise<boolean> {
    try {
      const legacyConfig = await this.getLegacyWhatsAppConfig(professionalId);
      const newSettings = await reminderSettingsService.getReminderSettings(professionalId);
      
      // Há configurações legadas e não há configurações no novo sistema
      return !!legacyConfig && !newSettings;
    } catch (error) {
      console.error('Erro ao verificar migração:', error);
      return false;
    }
  }

  /**
   * Obtém estatísticas de migração
   */
  async getMigrationStats(): Promise<{
    totalProfessionals: number;
    withLegacyConfig: number;
    withNewConfig: number;
    needsMigration: number;
  }> {
    try {
      // Buscar todos os profissionais
      const { data: professionals, error: profError } = await supabase
        .from('professionals')
        .select('id');

      if (profError) throw profError;

      // Buscar configurações legadas
      const { data: legacyConfigs, error: legacyError } = await supabase
        .from('whatsapp_configs')
        .select('professional_id');

      if (legacyError) throw legacyError;

      // Buscar configurações novas
      const { data: newConfigs, error: newError } = await supabase
        .from('reminder_settings')
        .select('professional_id');

      if (newError) throw newError;

      const totalProfessionals = professionals?.length || 0;
      const withLegacyConfig = legacyConfigs?.length || 0;
      const withNewConfig = newConfigs?.length || 0;
      
      // Calcular quantos precisam de migração
      const legacyIds = new Set(legacyConfigs?.map(c => c.professional_id) || []);
      const newIds = new Set(newConfigs?.map(c => c.professional_id) || []);
      
      const needsMigration = Array.from(legacyIds).filter(id => !newIds.has(id)).length;

      return {
        totalProfessionals,
        withLegacyConfig,
        withNewConfig,
        needsMigration
      };

    } catch (error) {
      console.error('Erro ao obter estatísticas de migração:', error);
      return {
        totalProfessionals: 0,
        withLegacyConfig: 0,
        withNewConfig: 0,
        needsMigration: 0
      };
    }
  }

  // =====================================================
  // TEMPLATES PADRÃO
  // =====================================================

  private getDefaultWhatsAppTemplate(): string {
    return `Olá {clientName}! 👋

⏰ Este é um lembrete do seu agendamento:

📅 Data: {appointmentDate}
⏰ Horário: {appointmentTime}
👨‍⚕️ Profissional: {professionalName}
🔧 Serviço: {serviceName}
📍 Endereço: {professionalAddress}

Nos vemos em breve!

Em caso de dúvidas ou necessidade de reagendamento, entre em contato conosco.

*Código:* {confirmationCode}`;
  }

  private getDefaultEmailTemplate(): string {
    return `Olá {clientName},

Este é um lembrete do seu agendamento:

Data: {appointmentDate}
Horário: {appointmentTime}
Profissional: {professionalName}
Serviço: {serviceName}
Endereço: {professionalAddress}

Para confirmar, cancelar ou reagendar, use o código: {confirmationCode}

Atenciosamente,
{professionalName}`;
  }

  private getDefaultSMSTemplate(): string {
    return `Lembrete: {appointmentDate} às {appointmentTime} com {professionalName} em {professionalAddress}. Confirme: {confirmationCode}`;
  }
}

// =====================================================
// INSTÂNCIA SINGLETON
// =====================================================

export const reminderMigrationService = new ReminderMigrationService();