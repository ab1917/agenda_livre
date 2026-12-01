/**
 * Serviço para gerenciamento de configurações de lembrete
 * 
 * Este serviço fornece operações CRUD para as configurações
 * de lembrete dos profissionais, incluindo validação e
 * configurações padrão.
 */

import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/database.types';
import type {
  ReminderSettings,
  UpdateReminderSettingsRequest,
  NotificationChannel,
  ReminderSettingsValidation
} from '@/types/reminder.types';
import { reminderMigrationService } from './ReminderMigrationService';

// =====================================================
// TIPOS PARA OPERAÇÕES DO BANCO
// =====================================================

type ReminderSettingsRow = Database['public']['Tables']['reminder_settings']['Row'];
type ReminderSettingsInsert = Database['public']['Tables']['reminder_settings']['Insert'];
type ReminderSettingsUpdate = Database['public']['Tables']['reminder_settings']['Update'];

// =====================================================
// CONFIGURAÇÕES DE VALIDAÇÃO
// =====================================================

const VALIDATION_RULES: ReminderSettingsValidation = {
  reminderTimes: {
    min: 5, // mínimo 5 minutos antes
    max: 10080, // máximo 7 dias antes (7 * 24 * 60)
    maxCount: 5 // máximo 5 lembretes por agendamento
  },
  templates: {
    maxLength: 1000,
    requiredVariables: ['clientName', 'appointmentDate', 'appointmentTime']
  },
  autoCancelHours: {
    min: 0,
    max: 48 // máximo 48 horas
  }
};

// =====================================================
// CLASSE DO SERVIÇO
// =====================================================

export class ReminderSettingsService {

  /**
   * Converte dados do banco para interface ReminderSettings
   */
  private mapToReminderSettings(row: ReminderSettingsRow): ReminderSettings {
    return {
      id: row.id,
      professionalId: row.professional_id,
      isActive: row.is_active,
      reminderTimes: row.reminder_times,
      notificationChannels: row.notification_channels as NotificationChannel[],
      whatsappTemplate: row.whatsapp_template,
      emailTemplate: row.email_template,
      smsTemplate: row.sms_template,
      autoCancelHours: row.auto_cancel_hours,
      quietHoursEnabled: (row as any).quiet_hours_enabled ?? true,
      quietHoursStart: (row as any).quiet_hours_start ?? '20:00:00',
      quietHoursEnd: (row as any).quiet_hours_end ?? '06:00:00',
      timezone: (row as any).timezone ?? 'America/Sao_Paulo',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  /**
   * Busca configurações de lembrete de um profissional
   */
  async getReminderSettings(professionalId: string): Promise<ReminderSettings | null> {
    try {
      console.log('🔍 Buscando configurações de lembrete para profissional:', professionalId);

      const { data, error } = await supabase
        .from('reminder_settings')
        .select('*')
        .eq('professional_id', professionalId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Não encontrado - retorna null
          console.log('⚠️ Configurações não encontradas, será necessário criar padrão');
          return null;
        }
        throw error;
      }

      console.log('✅ Configurações encontradas');
      return this.mapToReminderSettings(data);
    } catch (error) {
      console.error('❌ Erro ao buscar configurações de lembrete:', error);
      throw error;
    }
  }

  /**
   * Busca ou cria configurações padrão para um profissional
   */
  async getOrCreateReminderSettings(professionalId: string): Promise<ReminderSettings> {
    try {
      // Primeiro tenta buscar configurações existentes
      let settings = await this.getReminderSettings(professionalId);

      // Se não existir, cria configurações padrão
      if (!settings) {
        console.log('🔧 Criando configurações padrão para profissional:', professionalId);
        settings = await this.createDefaultReminderSettings(professionalId);
      }

      return settings;
    } catch (error) {
      console.error('❌ Erro ao buscar ou criar configurações:', error);
      throw error;
    }
  }

  /**
   * Cria configurações padrão de lembrete para um profissional
   */
  async createDefaultReminderSettings(professionalId: string): Promise<ReminderSettings> {
    try {
      console.log('🆕 Criando configurações padrão para profissional:', professionalId);

      const defaultSettings = {
        professional_id: professionalId,
        is_active: true,
        reminder_times: [1440, 120, 30], // 24h, 2h, 30min
        notification_channels: ['whatsapp', 'email'],
        whatsapp_template: this.getDefaultWhatsAppTemplate(),
        email_template: this.getDefaultEmailTemplate(),
        sms_template: this.getDefaultSMSTemplate(),
        auto_cancel_hours: 2,
        quiet_hours_enabled: true,
        quiet_hours_start: '20:00:00',
        quiet_hours_end: '06:00:00',
        timezone: 'America/Sao_Paulo'
      } as any;

      const { data, error } = await supabase
        .from('reminder_settings')
        .insert(defaultSettings)
        .select()
        .single();

      if (error) {
        // Se já existe (race condition), busca o existente
        if (error.code === '23505') {
          console.log('⚠️ Configurações já existem, buscando...');
          const existing = await this.getReminderSettings(professionalId);
          if (existing) return existing;
        }
        throw error;
      }

      console.log('✅ Configurações padrão criadas com sucesso');
      return this.mapToReminderSettings(data);
    } catch (error) {
      console.error('❌ Erro ao criar configurações padrão:', error);
      throw error;
    }
  }

  /**
   * Atualiza configurações de lembrete (com UPSERT para evitar erro PGRST116)
   */
  async updateReminderSettings(
    professionalId: string,
    updates: UpdateReminderSettingsRequest
  ): Promise<ReminderSettings> {
    try {
      console.log('🔄 Atualizando configurações para profissional:', professionalId);

      // Validar dados antes de atualizar
      this.validateReminderSettings(updates);

      // Primeiro, tentar buscar configurações existentes
      const existingSettings = await this.getReminderSettings(professionalId);

      if (!existingSettings) {
        // Se não existir, criar configurações padrão primeiro
        console.log('⚠️ Configurações não existem, criando padrão...');
        const defaultSettings = await this.createDefaultReminderSettings(professionalId);

        // Agora aplicar as atualizações
        if (Object.keys(updates).length === 0) {
          return defaultSettings;
        }
      }

      // Preparar dados para UPSERT
      const upsertData: ReminderSettingsInsert = {
        professional_id: professionalId,
        updated_at: new Date().toISOString()
      };

      // Aplicar campos fornecidos ou manter valores existentes
      if (updates.isActive !== undefined) {
        upsertData.is_active = updates.isActive;
      } else if (existingSettings) {
        upsertData.is_active = existingSettings.isActive;
      }

      if (updates.reminderTimes) {
        upsertData.reminder_times = updates.reminderTimes;
      } else if (existingSettings) {
        upsertData.reminder_times = existingSettings.reminderTimes;
      }

      if (updates.notificationChannels) {
        upsertData.notification_channels = updates.notificationChannels;
      } else if (existingSettings) {
        upsertData.notification_channels = existingSettings.notificationChannels;
      }

      if (updates.whatsappTemplate) {
        upsertData.whatsapp_template = updates.whatsappTemplate;
      } else if (existingSettings) {
        upsertData.whatsapp_template = existingSettings.whatsappTemplate;
      }

      if (updates.emailTemplate) {
        upsertData.email_template = updates.emailTemplate;
      } else if (existingSettings) {
        upsertData.email_template = existingSettings.emailTemplate;
      }

      if (updates.smsTemplate) {
        upsertData.sms_template = updates.smsTemplate;
      } else if (existingSettings) {
        upsertData.sms_template = existingSettings.smsTemplate;
      }

      if (updates.autoCancelHours !== undefined) {
        upsertData.auto_cancel_hours = updates.autoCancelHours;
      } else if (existingSettings) {
        upsertData.auto_cancel_hours = existingSettings.autoCancelHours;
      }

      // Campos de quiet hours
      if (updates.quietHoursEnabled !== undefined) {
        (upsertData as any).quiet_hours_enabled = updates.quietHoursEnabled;
      } else if (existingSettings) {
        (upsertData as any).quiet_hours_enabled = existingSettings.quietHoursEnabled ?? true;
      }

      if (updates.quietHoursStart) {
        (upsertData as any).quiet_hours_start = updates.quietHoursStart;
      } else if (existingSettings) {
        (upsertData as any).quiet_hours_start = existingSettings.quietHoursStart ?? '20:00:00';
      }

      if (updates.quietHoursEnd) {
        (upsertData as any).quiet_hours_end = updates.quietHoursEnd;
      } else if (existingSettings) {
        (upsertData as any).quiet_hours_end = existingSettings.quietHoursEnd ?? '06:00:00';
      }

      if (updates.timezone) {
        (upsertData as any).timezone = updates.timezone;
      } else if (existingSettings) {
        (upsertData as any).timezone = existingSettings.timezone ?? 'America/Sao_Paulo';
      }

      // Usar UPSERT para evitar erro PGRST116
      const { data, error } = await supabase
        .from('reminder_settings')
        .upsert(upsertData, {
          onConflict: 'professional_id',
          ignoreDuplicates: false
        })
        .select()
        .single();

      if (error) throw error;

      const updatedSettings = this.mapToReminderSettings(data);

      // Sincronizar com sistema legado (whatsapp_configs)
      try {
        await reminderMigrationService.syncWithLegacySystem(professionalId);
        console.log('✅ Sincronização com sistema legado concluída');
      } catch (syncError) {
        console.warn('⚠️ Erro na sincronização com sistema legado:', syncError);
        // Não falhar a operação principal por erro de sincronização
      }

      console.log('✅ Configurações atualizadas com sucesso');
      return updatedSettings;
    } catch (error) {
      console.error('❌ Erro ao atualizar configurações:', error);
      throw error;
    }
  }

  /**
   * Ativa ou desativa lembretes para um profissional
   */
  async toggleReminderSettings(professionalId: string, isActive: boolean): Promise<ReminderSettings> {
    try {
      console.log(`🔄 ${isActive ? 'Ativando' : 'Desativando'} lembretes para profissional:`, professionalId);

      // Usar o método updateReminderSettings que já tem a lógica de UPSERT
      return await this.updateReminderSettings(professionalId, { isActive });
    } catch (error) {
      console.error('❌ Erro ao alterar status dos lembretes:', error);
      throw error;
    }
  }

  /**
   * Deleta configurações de lembrete (desativa em vez de deletar)
   */
  async deleteReminderSettings(professionalId: string): Promise<void> {
    try {
      console.log('🗑️ Desativando configurações para profissional:', professionalId);

      // Em vez de deletar, apenas desativa
      await this.toggleReminderSettings(professionalId, false);

      console.log('✅ Configurações desativadas com sucesso');
    } catch (error) {
      console.error('❌ Erro ao desativar configurações:', error);
      throw error;
    }
  }

  // =====================================================
  // MÉTODOS DE VALIDAÇÃO
  // =====================================================

  /**
   * Valida configurações de lembrete
   */
  private validateReminderSettings(settings: UpdateReminderSettingsRequest): void {
    // Validar tempos de lembrete
    if (settings.reminderTimes) {
      this.validateReminderTimes(settings.reminderTimes);
    }

    // Validar canais de notificação
    if (settings.notificationChannels) {
      this.validateNotificationChannels(settings.notificationChannels);
    }

    // Validar templates
    if (settings.whatsappTemplate) {
      this.validateTemplate(settings.whatsappTemplate, 'WhatsApp');
    }
    if (settings.emailTemplate) {
      this.validateTemplate(settings.emailTemplate, 'Email');
    }
    if (settings.smsTemplate) {
      this.validateTemplate(settings.smsTemplate, 'SMS');
    }

    // Validar horas de cancelamento automático
    if (settings.autoCancelHours !== undefined) {
      this.validateAutoCancelHours(settings.autoCancelHours);
    }
  }

  /**
   * Valida tempos de lembrete
   */
  private validateReminderTimes(reminderTimes: number[]): void {
    if (reminderTimes.length === 0) {
      throw new Error('Pelo menos um tempo de lembrete deve ser configurado');
    }

    if (reminderTimes.length > VALIDATION_RULES.reminderTimes.maxCount) {
      throw new Error(`Máximo de ${VALIDATION_RULES.reminderTimes.maxCount} lembretes permitidos`);
    }

    for (const time of reminderTimes) {
      if (time < VALIDATION_RULES.reminderTimes.min) {
        throw new Error(`Tempo mínimo de lembrete: ${VALIDATION_RULES.reminderTimes.min} minutos`);
      }
      if (time > VALIDATION_RULES.reminderTimes.max) {
        throw new Error(`Tempo máximo de lembrete: ${VALIDATION_RULES.reminderTimes.max} minutos`);
      }
    }

    // Verificar duplicatas
    const uniqueTimes = [...new Set(reminderTimes)];
    if (uniqueTimes.length !== reminderTimes.length) {
      throw new Error('Tempos de lembrete duplicados não são permitidos');
    }
  }

  /**
   * Valida canais de notificação
   */
  private validateNotificationChannels(channels: NotificationChannel[]): void {
    if (channels.length === 0) {
      throw new Error('Pelo menos um canal de notificação deve ser selecionado');
    }

    const validChannels: NotificationChannel[] = ['whatsapp', 'email', 'sms'];
    for (const channel of channels) {
      if (!validChannels.includes(channel)) {
        throw new Error(`Canal de notificação inválido: ${channel}`);
      }
    }
  }

  /**
   * Valida template de mensagem
   */
  private validateTemplate(template: string, type: string): void {
    if (template.length > VALIDATION_RULES.templates.maxLength) {
      throw new Error(`Template ${type} muito longo (máximo ${VALIDATION_RULES.templates.maxLength} caracteres)`);
    }

    // Verificar variáveis obrigatórias
    for (const variable of VALIDATION_RULES.templates.requiredVariables) {
      if (!template.includes(`{${variable}}`)) {
        throw new Error(`Template ${type} deve conter a variável {${variable}}`);
      }
    }
  }

  /**
   * Valida horas de cancelamento automático
   */
  private validateAutoCancelHours(hours: number): void {
    if (hours < VALIDATION_RULES.autoCancelHours.min) {
      throw new Error(`Mínimo de ${VALIDATION_RULES.autoCancelHours.min} horas para cancelamento automático`);
    }
    if (hours > VALIDATION_RULES.autoCancelHours.max) {
      throw new Error(`Máximo de ${VALIDATION_RULES.autoCancelHours.max} horas para cancelamento automático`);
    }
  }

  // =====================================================
  // TEMPLATES PADRÃO
  // =====================================================

  /**
   * Template padrão para WhatsApp
   */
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

  /**
   * Template padrão para Email
   */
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

  /**
   * Template padrão para SMS
   */
  private getDefaultSMSTemplate(): string {
    return `Lembrete: {appointmentDate} às {appointmentTime} com {professionalName} em {professionalAddress}. Confirme: {confirmationCode}`;
  }

  // =====================================================
  // MÉTODOS UTILITÁRIOS
  // =====================================================

  /**
   * Converte minutos em texto legível
   */
  static formatReminderTime(minutes: number): string {
    if (minutes < 60) {
      return `${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours < 24) {
      let result = `${hours} hora${hours !== 1 ? 's' : ''}`;
      if (remainingMinutes > 0) {
        result += ` e ${remainingMinutes} minuto${remainingMinutes !== 1 ? 's' : ''}`;
      }
      return result;
    }

    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    let result = `${days} dia${days !== 1 ? 's' : ''}`;
    if (remainingHours > 0) {
      result += ` e ${remainingHours} hora${remainingHours !== 1 ? 's' : ''}`;
    }
    return result;
  }

  /**
   * Obtém configurações de validação
   */
  static getValidationRules(): ReminderSettingsValidation {
    return VALIDATION_RULES;
  }

  /**
   * Verifica se um canal está disponível
   */
  static isChannelAvailable(channel: NotificationChannel): boolean {
    // Aqui você pode adicionar lógica para verificar se o canal está configurado
    // Por exemplo, verificar se WhatsApp está conectado, se email está configurado, etc.
    return true; // Por enquanto, todos os canais estão disponíveis
  }
}

// =====================================================
// INSTÂNCIA SINGLETON
// =====================================================

export const reminderSettingsService = new ReminderSettingsService();