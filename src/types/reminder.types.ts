/**
 * Tipos para o sistema de lembretes de agendamento
 * 
 * Este arquivo define todas as interfaces e tipos necessários
 * para o sistema de lembretes automáticos.
 */

// =====================================================
// TIPOS BÁSICOS
// =====================================================

export type NotificationChannel = 'whatsapp' | 'email' | 'sms';

export type ReminderStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'cancelled';

export type ResponseType = 'confirmed' | 'rescheduled' | 'cancelled';

export type AppointmentReminderStatus = 'pending' | 'sent' | 'confirmed' | 'no_response';

// =====================================================
// INTERFACES PRINCIPAIS
// =====================================================

/**
 * Configurações de lembrete por profissional
 */
export interface ReminderSettings {
  id: string;
  professionalId: string;
  isActive: boolean;
  reminderTimes: number[]; // minutos antes do agendamento
  notificationChannels: NotificationChannel[];
  whatsappTemplate: string;
  emailTemplate: string;
  smsTemplate: string;
  autoCancelHours: number;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string; // HH:MM:SS
  quietHoursEnd?: string; // HH:MM:SS
  timezone?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Instância individual de lembrete
 */
export interface AppointmentReminder {
  id: string;
  appointmentId: string;
  professionalId: string;
  reminderTime: string; // ISO timestamp
  notificationChannel: NotificationChannel;
  status: ReminderStatus;
  sentAt?: string;
  deliveredAt?: string;
  responseReceivedAt?: string;
  responseType?: ResponseType;
  retryCount: number;
  errorMessage?: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Resposta do cliente ao lembrete
 */
export interface ReminderResponse {
  id: string;
  reminderId: string;
  appointmentId: string;
  responseType: ResponseType;
  responseData: Record<string, any>;
  clientPhone?: string;
  clientEmail?: string;
  processed: boolean;
  processedAt?: string;
  createdAt: string;
}

// =====================================================
// INTERFACES PARA OPERAÇÕES
// =====================================================

/**
 * Dados para criar um novo lembrete
 */
export interface CreateReminderRequest {
  appointmentId: string;
  professionalId: string;
  appointmentDate: string;
  appointmentTime: string;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  serviceName?: string;
}

/**
 * Dados para atualizar configurações de lembrete
 */
export interface UpdateReminderSettingsRequest {
  isActive?: boolean;
  reminderTimes?: number[];
  notificationChannels?: NotificationChannel[];
  whatsappTemplate?: string;
  emailTemplate?: string;
  smsTemplate?: string;
  autoCancelHours?: number;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  timezone?: string;
}

/**
 * Dados para processar resposta do cliente
 */
export interface ProcessResponseRequest {
  reminderId: string;
  appointmentId: string;
  responseType: ResponseType;
  responseData?: Record<string, any>;
  clientPhone?: string;
  clientEmail?: string;
}

// =====================================================
// INTERFACES PARA TEMPLATES
// =====================================================

/**
 * Variáveis disponíveis para templates de mensagem
 */
export interface TemplateVariables {
  clientName: string;
  professionalName: string;
  appointmentDate: string; // formatado
  appointmentTime: string; // formatado
  serviceName: string;
  confirmationCode: string;
  location?: string;
  notes?: string;
}

/**
 * Template processado pronto para envio
 */
export interface ProcessedTemplate {
  subject?: string; // para email
  message: string;
  variables: TemplateVariables;
}

// =====================================================
// INTERFACES PARA NOTIFICAÇÕES
// =====================================================

/**
 * Dados para envio de notificação WhatsApp
 */
export interface WhatsAppNotificationData {
  instanceName: string;
  phone: string;
  message: string;
  buttons?: Array<{
    id: string;
    text: string;
    type: 'reply' | 'url';
    url?: string;
  }>;
  evolutionApiUrl: string;
  evolutionApiKey: string;
}

/**
 * Dados para envio de notificação por email
 */
export interface EmailNotificationData {
  to: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  replyTo?: string;
}

/**
 * Dados para envio de notificação por SMS
 */
export interface SMSNotificationData {
  phone: string;
  message: string;
  senderId?: string;
}

// =====================================================
// INTERFACES PARA ESTATÍSTICAS
// =====================================================

/**
 * Estatísticas de lembretes por profissional
 */
export interface ReminderStats {
  totalReminders: number;
  sentReminders: number;
  deliveredReminders: number;
  failedReminders: number;
  confirmedAppointments: number;
  rescheduledAppointments: number;
  cancelledAppointments: number;
  noResponseAppointments: number;
  deliveryRate: number; // percentual
  responseRate: number; // percentual
  confirmationRate: number; // percentual
}

/**
 * Estatísticas por canal de notificação
 */
export interface ChannelStats {
  channel: NotificationChannel;
  sent: number;
  delivered: number;
  failed: number;
  responses: number;
  deliveryRate: number;
  responseRate: number;
}

/**
 * Estatísticas detalhadas com período
 */
export interface DetailedReminderStats {
  period: {
    start: string;
    end: string;
  };
  overall: ReminderStats;
  byChannel: ChannelStats[];
  dailyStats: Array<{
    date: string;
    sent: number;
    delivered: number;
    responses: number;
  }>;
}

// =====================================================
// INTERFACES PARA FILTROS E CONSULTAS
// =====================================================

/**
 * Filtros para consulta de lembretes
 */
export interface ReminderFilters {
  professionalId?: string;
  appointmentId?: string;
  status?: ReminderStatus;
  channel?: NotificationChannel;
  dateFrom?: string;
  dateTo?: string;
  hasResponse?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Resultado paginado de lembretes
 */
export interface PaginatedReminders {
  reminders: AppointmentReminder[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// =====================================================
// INTERFACES PARA ERROS E LOGS
// =====================================================

/**
 * Log de erro de lembrete
 */
export interface ReminderError {
  reminderId: string;
  errorType: 'delivery_failed' | 'invalid_contact' | 'service_unavailable' | 'template_error';
  errorMessage: string;
  retryCount: number;
  canRetry: boolean;
  timestamp: string;
}

/**
 * Log de atividade de lembrete
 */
export interface ReminderActivityLog {
  id: string;
  reminderId: string;
  action: 'created' | 'sent' | 'delivered' | 'failed' | 'responded' | 'cancelled';
  details: Record<string, any>;
  timestamp: string;
}

// =====================================================
// INTERFACES PARA CONFIGURAÇÃO DO SISTEMA
// =====================================================

/**
 * Configurações globais do sistema de lembretes
 */
export interface ReminderSystemConfig {
  maxRetryAttempts: number;
  retryDelayMinutes: number[];
  defaultReminderTimes: number[];
  enabledChannels: NotificationChannel[];
  templateValidation: boolean;
  autoCleanupDays: number;
}

// =====================================================
// TIPOS PARA DATABASE (Supabase)
// =====================================================

/**
 * Tipos para inserção no banco de dados
 */
export interface ReminderSettingsInsert {
  professional_id: string;
  is_active?: boolean;
  reminder_times?: number[];
  notification_channels?: string[];
  whatsapp_template?: string;
  email_template?: string;
  sms_template?: string;
  auto_cancel_hours?: number;
}

export interface AppointmentReminderInsert {
  appointment_id: string;
  professional_id: string;
  reminder_time: string;
  notification_channel: string;
  status?: string;
  metadata?: Record<string, any>;
}

export interface ReminderResponseInsert {
  reminder_id: string;
  appointment_id: string;
  response_type: string;
  response_data?: Record<string, any>;
  client_phone?: string;
  client_email?: string;
}

// =====================================================
// TIPOS PARA VALIDAÇÃO
// =====================================================

/**
 * Schema de validação para configurações de lembrete
 */
export interface ReminderSettingsValidation {
  reminderTimes: {
    min: number;
    max: number;
    maxCount: number;
  };
  templates: {
    maxLength: number;
    requiredVariables: string[];
  };
  autoCancelHours: {
    min: number;
    max: number;
  };
}

// =====================================================
// EXPORT DEFAULT
// =====================================================

export default {
  NotificationChannel,
  ReminderStatus,
  ResponseType,
  AppointmentReminderStatus
};