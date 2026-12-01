/**
 * Funções auxiliares para o sistema de lembretes
 * 
 * Este arquivo contém funções utilitárias para operações
 * relacionadas ao sistema de lembretes de agendamento.
 */

import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/database.types';
import type {
  ReminderSettings,
  AppointmentReminder,
  ReminderResponse,
  CreateReminderRequest,
  UpdateReminderSettingsRequest,
  ProcessResponseRequest,
  ReminderFilters,
  PaginatedReminders,
  TemplateVariables,
  ProcessedTemplate
} from '@/types/reminder.types';

// =====================================================
// TIPOS PARA OPERAÇÕES DO BANCO
// =====================================================

type ReminderSettingsRow = Database['public']['Tables']['reminder_settings']['Row'];
type ReminderSettingsInsert = Database['public']['Tables']['reminder_settings']['Insert'];
type ReminderSettingsUpdate = Database['public']['Tables']['reminder_settings']['Update'];

type AppointmentReminderRow = Database['public']['Tables']['appointment_reminders']['Row'];
type AppointmentReminderInsert = Database['public']['Tables']['appointment_reminders']['Insert'];
type AppointmentReminderUpdate = Database['public']['Tables']['appointment_reminders']['Update'];

type ReminderResponseRow = Database['public']['Tables']['reminder_responses']['Row'];
type ReminderResponseInsert = Database['public']['Tables']['reminder_responses']['Insert'];

// =====================================================
// FUNÇÕES DE CONVERSÃO
// =====================================================

/**
 * Converte dados do banco para interface ReminderSettings
 */
function mapToReminderSettings(row: ReminderSettingsRow): ReminderSettings {
  return {
    id: row.id,
    professionalId: row.professional_id,
    isActive: row.is_active,
    reminderTimes: row.reminder_times,
    notificationChannels: row.notification_channels as ('whatsapp' | 'email' | 'sms')[],
    whatsappTemplate: row.whatsapp_template,
    emailTemplate: row.email_template,
    smsTemplate: row.sms_template,
    autoCancelHours: row.auto_cancel_hours,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * Converte dados do banco para interface AppointmentReminder
 */
function mapToAppointmentReminder(row: AppointmentReminderRow): AppointmentReminder {
  return {
    id: row.id,
    appointmentId: row.appointment_id,
    professionalId: row.professional_id,
    reminderTime: row.reminder_time,
    notificationChannel: row.notification_channel as 'whatsapp' | 'email' | 'sms',
    status: row.status as 'pending' | 'sent' | 'delivered' | 'failed' | 'cancelled',
    sentAt: row.sent_at || undefined,
    deliveredAt: row.delivered_at || undefined,
    responseReceivedAt: row.response_received_at || undefined,
    responseType: row.response_type as 'confirmed' | 'rescheduled' | 'cancelled' | undefined,
    retryCount: row.retry_count,
    errorMessage: row.error_message || undefined,
    metadata: row.metadata || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * Converte dados do banco para interface ReminderResponse
 */
function mapToReminderResponse(row: ReminderResponseRow): ReminderResponse {
  return {
    id: row.id,
    reminderId: row.reminder_id,
    appointmentId: row.appointment_id,
    responseType: row.response_type as 'confirmed' | 'reschedule_requested' | 'cancelled',
    responseData: row.response_data || {},
    clientPhone: row.client_phone || undefined,
    clientEmail: row.client_email || undefined,
    processed: row.processed,
    processedAt: row.processed_at || undefined,
    createdAt: row.created_at
  };
}

// =====================================================
// OPERAÇÕES DE CONFIGURAÇÕES DE LEMBRETE
// =====================================================

/**
 * Busca configurações de lembrete de um profissional
 */
export async function getReminderSettings(professionalId: string): Promise<ReminderSettings | null> {
  try {
    const { data, error } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('professional_id', professionalId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Não encontrado - retorna null
        return null;
      }
      throw error;
    }

    return mapToReminderSettings(data);
  } catch (error) {
    console.error('Erro ao buscar configurações de lembrete:', error);
    throw error;
  }
}

/**
 * Cria configurações padrão de lembrete para um profissional
 */
export async function createDefaultReminderSettings(professionalId: string): Promise<ReminderSettings> {
  try {
    const defaultSettings: ReminderSettingsInsert = {
      professional_id: professionalId,
      is_active: true,
      reminder_times: [1440, 120, 30], // 24h, 2h, 30min
      notification_channels: ['whatsapp', 'email'],
      whatsapp_template: 'Olá {clientName}! 👋 Lembrete do seu agendamento:\n\n📅 Data: {appointmentDate}\n⏰ Horário: {appointmentTime}\n👨‍⚕️ Profissional: {professionalName}\n💼 Serviço: {serviceName}\n\nPor favor, confirme sua presença:\n✅ CONFIRMAR\n📅 REAGENDAR\n❌ CANCELAR\n\nCódigo: {confirmationCode}',
      email_template: 'Lembrete: Agendamento em {appointmentDate} às {appointmentTime} com {professionalName}. Serviço: {serviceName}. Código de confirmação: {confirmationCode}',
      sms_template: 'Lembrete: {appointmentDate} {appointmentTime} - {professionalName}. Confirme: {confirmationCode}',
      auto_cancel_hours: 2
    };

    const { data, error } = await supabase
      .from('reminder_settings')
      .insert(defaultSettings)
      .select()
      .single();

    if (error) throw error;

    return mapToReminderSettings(data);
  } catch (error) {
    console.error('Erro ao criar configurações padrão de lembrete:', error);
    throw error;
  }
}

/**
 * Atualiza configurações de lembrete
 */
export async function updateReminderSettings(
  professionalId: string,
  updates: UpdateReminderSettingsRequest
): Promise<ReminderSettings> {
  try {
    const updateData: ReminderSettingsUpdate = {
      professional_id: professionalId,
      updated_at: new Date().toISOString()
    };

    if (updates.isActive !== undefined) updateData.is_active = updates.isActive;
    if (updates.reminderTimes) updateData.reminder_times = updates.reminderTimes;
    if (updates.notificationChannels) updateData.notification_channels = updates.notificationChannels;
    if (updates.whatsappTemplate) updateData.whatsapp_template = updates.whatsappTemplate;
    if (updates.emailTemplate) updateData.email_template = updates.emailTemplate;
    if (updates.smsTemplate) updateData.sms_template = updates.smsTemplate;
    if (updates.autoCancelHours !== undefined) updateData.auto_cancel_hours = updates.autoCancelHours;

    const { data, error } = await supabase
      .from('reminder_settings')
      .update(updateData)
      .eq('professional_id', professionalId)
      .select()
      .single();

    if (error) throw error;

    return mapToReminderSettings(data);
  } catch (error) {
    console.error('Erro ao atualizar configurações de lembrete:', error);
    throw error;
  }
}

// =====================================================
// OPERAÇÕES DE LEMBRETES
// =====================================================

/**
 * Cria um novo lembrete
 */
export async function createReminder(
  appointmentId: string,
  professionalId: string,
  reminderTime: string,
  notificationChannel: 'whatsapp' | 'email' | 'sms'
): Promise<AppointmentReminder> {
  try {
    const reminderData: AppointmentReminderInsert = {
      appointment_id: appointmentId,
      professional_id: professionalId,
      reminder_time: reminderTime,
      notification_channel: notificationChannel,
      status: 'pending',
      retry_count: 0,
      metadata: {}
    };

    const { data, error } = await supabase
      .from('appointment_reminders')
      .insert(reminderData)
      .select()
      .single();

    if (error) throw error;

    return mapToAppointmentReminder(data);
  } catch (error) {
    console.error('Erro ao criar lembrete:', error);
    throw error;
  }
}

/**
 * Busca lembretes com filtros
 */
export async function getReminders(filters: ReminderFilters = {}): Promise<PaginatedReminders> {
  try {
    let query = supabase.from('appointment_reminders').select('*', { count: 'exact' });

    // Aplicar filtros
    if (filters.professionalId) {
      query = query.eq('professional_id', filters.professionalId);
    }
    if (filters.appointmentId) {
      query = query.eq('appointment_id', filters.appointmentId);
    }
    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    if (filters.channel) {
      query = query.eq('notification_channel', filters.channel);
    }
    if (filters.dateFrom) {
      query = query.gte('reminder_time', filters.dateFrom);
    }
    if (filters.dateTo) {
      query = query.lte('reminder_time', filters.dateTo);
    }
    if (filters.hasResponse !== undefined) {
      if (filters.hasResponse) {
        query = query.not('response_received_at', 'is', null);
      } else {
        query = query.is('response_received_at', null);
      }
    }

    // Paginação
    const limit = filters.limit || 50;
    const offset = filters.offset || 0;
    query = query.range(offset, offset + limit - 1);

    // Ordenação
    query = query.order('reminder_time', { ascending: false });

    const { data, error, count } = await query;

    if (error) throw error;

    const reminders = data?.map(mapToAppointmentReminder) || [];
    const total = count || 0;
    const page = Math.floor(offset / limit) + 1;
    const hasMore = offset + limit < total;

    return {
      reminders,
      total,
      page,
      limit,
      hasMore
    };
  } catch (error) {
    console.error('Erro ao buscar lembretes:', error);
    throw error;
  }
}

/**
 * Atualiza status de um lembrete
 */
export async function updateReminderStatus(
  reminderId: string,
  status: 'pending' | 'sent' | 'delivered' | 'failed' | 'cancelled',
  metadata?: Record<string, any>
): Promise<AppointmentReminder> {
  try {
    const updateData: AppointmentReminderUpdate = {
      status,
      updated_at: new Date().toISOString()
    };

    if (status === 'sent') {
      updateData.sent_at = new Date().toISOString();
    }
    if (status === 'delivered') {
      updateData.delivered_at = new Date().toISOString();
    }
    if (metadata) {
      updateData.metadata = metadata;
    }

    const { data, error } = await supabase
      .from('appointment_reminders')
      .update(updateData)
      .eq('id', reminderId)
      .select()
      .single();

    if (error) throw error;

    return mapToAppointmentReminder(data);
  } catch (error) {
    console.error('Erro ao atualizar status do lembrete:', error);
    throw error;
  }
}

/**
 * Cancela todos os lembretes pendentes de um agendamento
 */
export async function cancelAppointmentReminders(appointmentId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('appointment_reminders')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString()
      })
      .eq('appointment_id', appointmentId)
      .in('status', ['pending']);

    if (error) throw error;
  } catch (error) {
    console.error('Erro ao cancelar lembretes do agendamento:', error);
    throw error;
  }
}

// =====================================================
// OPERAÇÕES DE RESPOSTAS
// =====================================================

/**
 * Cria uma resposta de lembrete
 */
export async function createReminderResponse(
  request: ProcessResponseRequest
): Promise<ReminderResponse> {
  try {
    const responseData: ReminderResponseInsert = {
      reminder_id: request.reminderId,
      appointment_id: request.appointmentId,
      response_type: request.responseType,
      response_data: request.responseData || {},
      client_phone: request.clientPhone,
      client_email: request.clientEmail,
      processed: false
    };

    const { data, error } = await supabase
      .from('reminder_responses')
      .insert(responseData)
      .select()
      .single();

    if (error) throw error;

    return mapToReminderResponse(data);
  } catch (error) {
    console.error('Erro ao criar resposta de lembrete:', error);
    throw error;
  }
}

// =====================================================
// FUNÇÕES DE TEMPLATE
// =====================================================

/**
 * Processa template de mensagem substituindo variáveis
 */
export function processTemplate(
  template: string,
  variables: TemplateVariables
): ProcessedTemplate {
  let processedMessage = template;

  // Substituir todas as variáveis
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{${key}}`, 'g');
    processedMessage = processedMessage.replace(regex, value || '');
  });

  return {
    message: processedMessage,
    variables
  };
}

/**
 * Valida se um template contém variáveis obrigatórias
 */
export function validateTemplate(template: string, requiredVariables: string[]): boolean {
  return requiredVariables.every(variable => 
    template.includes(`{${variable}}`)
  );
}

/**
 * Extrai variáveis de um template
 */
export function extractTemplateVariables(template: string): string[] {
  const matches = template.match(/{([^}]+)}/g);
  if (!matches) return [];
  
  return matches.map(match => match.slice(1, -1));
}

// =====================================================
// FUNÇÕES UTILITÁRIAS
// =====================================================

/**
 * Gera código de confirmação único
 */
export function generateConfirmationCode(): string {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

/**
 * Calcula horários de lembrete baseado nas configurações
 */
export function calculateReminderTimes(
  appointmentDateTime: Date,
  reminderTimes: number[]
): Date[] {
  return reminderTimes
    .map(minutes => {
      const reminderTime = new Date(appointmentDateTime);
      reminderTime.setMinutes(reminderTime.getMinutes() - minutes);
      return reminderTime;
    })
    .filter(time => time > new Date()) // Apenas lembretes futuros
    .sort((a, b) => a.getTime() - b.getTime()); // Ordenar cronologicamente
}

/**
 * Formata data para exibição
 */
export function formatAppointmentDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Formata hora para exibição
 */
export function formatAppointmentTime(date: Date): string {
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Verifica se um lembrete pode ser reenviado
 */
export function canRetryReminder(reminder: AppointmentReminder): boolean {
  const maxRetries = 3;
  const retryDelay = 5; // minutos
  
  if (reminder.retryCount >= maxRetries) return false;
  if (reminder.status !== 'failed') return false;
  
  if (reminder.sentAt) {
    const lastAttempt = new Date(reminder.sentAt);
    const now = new Date();
    const minutesSinceLastAttempt = (now.getTime() - lastAttempt.getTime()) / (1000 * 60);
    
    return minutesSinceLastAttempt >= retryDelay;
  }
  
  return true;
}