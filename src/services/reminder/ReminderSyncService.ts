/**
 * Serviço de sincronização entre sistemas de lembrete
 * 
 * Este serviço mantém sincronização bidirecional entre:
 * - Sistema novo (reminder_settings) - Múltiplos horários e canais
 * - Sistema legado (whatsapp_configs) - Compatibilidade com n8n workflows
 */

import { supabase } from '@/integrations/supabase/client';
import { reminderSettingsService } from './ReminderSettingsService';
import type { ReminderSettings, UpdateReminderSettingsRequest } from '@/types/reminder.types';

// =====================================================
// TIPOS PARA SINCRONIZAÇÃO
// =====================================================

interface WhatsAppConfig {
  id: string;
  professional_id: string;
  reminder_enabled: boolean;
  reminder_delay_hours: number;
  reminder_template: string;
  confirmation_enabled: boolean;
  confirmation_template: string;
}

interface SyncResult {
  success: boolean;
  message: string;
  error?: string;
}

// =====================================================
// CLASSE DO SERVIÇO
// =====================================================

export class ReminderSyncService {

  /**
   * Sincroniza configurações do sistema novo para o legado
   * Mantém compatibilidade com workflows n8n existentes
   */
  async syncNewToLegacy(professionalId: string): Promise<SyncResult> {
    try {
      console.log('🔄 Sincronizando configurações novo → legado para:', professionalId);

      // Buscar configurações do sistema novo
      const newSettings = await reminderSettingsService.getReminderSettings(professionalId);
      
      if (!newSettings) {
        return {
          success: false,
          message: 'Nenhuma configuração encontrada no sistema novo'
        };
      }

      // Buscar configurações legadas
      const { data: legacyConfig, error: fetchError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      // Converter configurações novas para formato legado
      const legacyData = this.convertNewToLegacyFormat(newSettings);

      if (legacyConfig) {
        // Atualizar configurações existentes
        const { error: updateError } = await supabase
          .from('whatsapp_configs')
          .update({
            reminder_enabled: legacyData.reminder_enabled,
            reminder_delay_hours: legacyData.reminder_delay_hours,
            reminder_template: legacyData.reminder_template,
            updated_at: new Date().toISOString()
          })
          .eq('professional_id', professionalId);

        if (updateError) throw updateError;

        console.log('✅ Configurações legadas atualizadas');
      } else {
        // Criar configurações legadas se não existirem
        const { error: insertError } = await supabase
          .from('whatsapp_configs')
          .insert({
            professional_id: professionalId,
            instance_id: `instance_${professionalId}`,
            is_active: true,
            confirmation_enabled: true,
            confirmation_template: this.getDefaultConfirmationTemplate(),
            ...legacyData,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });

        if (insertError) throw insertError;

        console.log('✅ Configurações legadas criadas');
      }

      return {
        success: true,
        message: 'Sincronização novo → legado concluída'
      };

    } catch (error) {
      console.error('❌ Erro na sincronização novo → legado:', error);
      return {
        success: false,
        message: 'Erro na sincronização',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * Sincroniza configurações do sistema legado para o novo
   * Usado quando há alterações no módulo WhatsApp
   */
  async syncLegacyToNew(professionalId: string): Promise<SyncResult> {
    try {
      console.log('🔄 Sincronizando configurações legado → novo para:', professionalId);

      // Buscar configurações legadas
      const { data: legacyConfig, error: fetchError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          return {
            success: false,
            message: 'Nenhuma configuração legada encontrada'
          };
        }
        throw fetchError;
      }

      // Converter configurações legadas para formato novo
      const newData = this.convertLegacyToNewFormat(legacyConfig);

      // Atualizar sistema novo
      await reminderSettingsService.updateReminderSettings(professionalId, newData);

      console.log('✅ Configurações novas atualizadas');

      return {
        success: true,
        message: 'Sincronização legado → novo concluída'
      };

    } catch (error) {
      console.error('❌ Erro na sincronização legado → novo:', error);
      return {
        success: false,
        message: 'Erro na sincronização',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * Sincronização bidirecional automática
   * Detecta qual sistema foi alterado mais recentemente
   */
  async autoSync(professionalId: string): Promise<SyncResult> {
    try {
      // Buscar timestamps de ambos os sistemas
      const [newSettings, legacyConfig] = await Promise.all([
        reminderSettingsService.getReminderSettings(professionalId),
        this.getLegacyConfig(professionalId)
      ]);

      if (!newSettings && !legacyConfig) {
        return {
          success: false,
          message: 'Nenhuma configuração encontrada em ambos os sistemas'
        };
      }

      // Se apenas um sistema tem configurações, sincronizar para o outro
      if (newSettings && !legacyConfig) {
        return await this.syncNewToLegacy(professionalId);
      }

      if (!newSettings && legacyConfig) {
        return await this.syncLegacyToNew(professionalId);
      }

      // Se ambos existem, comparar timestamps
      const newTimestamp = new Date(newSettings!.updatedAt).getTime();
      const legacyTimestamp = new Date(legacyConfig!.updated_at).getTime();

      if (newTimestamp > legacyTimestamp) {
        // Sistema novo é mais recente
        return await this.syncNewToLegacy(professionalId);
      } else {
        // Sistema legado é mais recente
        return await this.syncLegacyToNew(professionalId);
      }

    } catch (error) {
      console.error('❌ Erro na sincronização automática:', error);
      return {
        success: false,
        message: 'Erro na sincronização automática',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * Remove configurações de lembrete do sistema legado
   * Mantém apenas confirmações
   */
  async removeLegacyReminderConfig(professionalId: string): Promise<SyncResult> {
    try {
      console.log('🗑️ Removendo configurações de lembrete do sistema legado:', professionalId);

      const { error } = await supabase
        .from('whatsapp_configs')
        .update({
          reminder_enabled: false,
          reminder_template: '',
          reminder_delay_hours: 0,
          updated_at: new Date().toISOString()
        })
        .eq('professional_id', professionalId);

      if (error) throw error;

      return {
        success: true,
        message: 'Configurações de lembrete removidas do sistema legado'
      };

    } catch (error) {
      console.error('❌ Erro ao remover configurações legadas:', error);
      return {
        success: false,
        message: 'Erro ao remover configurações legadas',
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  // =====================================================
  // MÉTODOS PRIVADOS
  // =====================================================

  private async getLegacyConfig(professionalId: string): Promise<WhatsAppConfig | null> {
    try {
      const { data, error } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('professional_id', professionalId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Erro ao buscar configurações legadas:', error);
      return null;
    }
  }

  private convertNewToLegacyFormat(newSettings: ReminderSettings) {
    // Usar o primeiro horário como horário principal (em horas)
    const primaryReminderMinutes = newSettings.reminderTimes[0] || 1440; // 24h padrão
    const reminderHours = Math.floor(primaryReminderMinutes / 60);

    return {
      reminder_enabled: newSettings.isActive && newSettings.notificationChannels.includes('whatsapp'),
      reminder_delay_hours: reminderHours,
      reminder_template: newSettings.whatsappTemplate
    };
  }

  private convertLegacyToNewFormat(legacyConfig: WhatsAppConfig): UpdateReminderSettingsRequest {
    // Converter horas para minutos
    const reminderMinutes = legacyConfig.reminder_delay_hours * 60;

    return {
      isActive: legacyConfig.reminder_enabled,
      reminderTimes: [reminderMinutes], // Apenas um horário no sistema legado
      notificationChannels: legacyConfig.reminder_enabled ? ['whatsapp'] : [],
      whatsappTemplate: legacyConfig.reminder_template || this.getDefaultWhatsAppTemplate(),
      emailTemplate: this.getDefaultEmailTemplate(),
      smsTemplate: this.getDefaultSMSTemplate(),
      autoCancelHours: 2 // Valor padrão
    };
  }

  private getDefaultConfirmationTemplate(): string {
    return `Olá {clientName}! 👋

Confirmamos seu agendamento:
📅 Data: {date}
⏰ Horário: {time}
💼 Serviço: {serviceName}
👨‍⚕️ Profissional: {professionalName}
📍 Endereço: {professionalAddress}

Responda SIM para confirmar ou NÃO para cancelar.`;
  }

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

Nos vemos em breve!

Em caso de dúvidas ou necessidade de reagendamento, entre em contato conosco.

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

export const reminderSyncService = new ReminderSyncService();