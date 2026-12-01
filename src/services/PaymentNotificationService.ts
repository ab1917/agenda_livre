import { supabase } from '@/integrations/supabase/client';
import { PaymentOverdueService, OverdueStatus } from './PaymentOverdueService';

export interface NotificationTemplate {
  id: string;
  type: 'email' | 'sms' | 'whatsapp';
  trigger: 'warning' | 'overdue' | 'blocked';
  subject?: string;
  content: string;
  variables: string[];
}

export interface NotificationLog {
  id: string;
  user_id: string;
  type: 'email' | 'sms' | 'whatsapp';
  trigger: 'warning' | 'overdue' | 'blocked';
  status: 'sent' | 'failed' | 'pending';
  sent_at?: string;
  error_message?: string;
  metadata?: any;
}

export class PaymentNotificationService {
  private static readonly NOTIFICATION_COOLDOWN = 24 * 60 * 60 * 1000; // 24 horas

  /**
   * Processa notificações automáticas baseadas no status de atraso
   */
  static async processAutomaticNotifications(userId: string): Promise<boolean> {
    try {
      const overdueStatus = await PaymentOverdueService.checkOverdueStatus(userId);
      
      if (!overdueStatus) return false;

      // Determinar tipo de notificação necessária
      let notificationType: 'warning' | 'overdue' | 'blocked' | null = null;

      if (overdueStatus.isBlocked) {
        notificationType = 'blocked';
      } else if (overdueStatus.shouldShowWarning) {
        notificationType = 'overdue';
      } else if (overdueStatus.isOverdue && overdueStatus.daysPastDue >= 1) {
        notificationType = 'warning';
      }

      if (!notificationType) return false;

      // Verificar se já foi enviada recentemente
      const canSend = await this.canSendNotification(userId, notificationType);
      if (!canSend) return false;

      // Enviar notificações
      const emailSent = await this.sendEmailNotification(userId, notificationType, overdueStatus);
      const smsSent = await this.sendSMSNotification(userId, notificationType, overdueStatus);

      return emailSent || smsSent;

    } catch (error) {
      console.error('Erro ao processar notificações automáticas:', error);
      return false;
    }
  }

  /**
   * Verifica se pode enviar notificação (cooldown)
   */
  private static async canSendNotification(
    userId: string, 
    type: 'warning' | 'overdue' | 'blocked'
  ): Promise<boolean> {
    try {
      const { data: lastNotification } = await supabase
        .from('payment_notification_logs')
        .select('sent_at')
        .eq('user_id', userId)
        .eq('trigger', type)
        .eq('status', 'sent')
        .order('sent_at', { ascending: false })
        .limit(1)
        .single();

      if (!lastNotification) return true;

      const lastSent = new Date(lastNotification.sent_at);
      const now = new Date();
      const timeDiff = now.getTime() - lastSent.getTime();

      return timeDiff >= this.NOTIFICATION_COOLDOWN;

    } catch (error) {
      console.error('Erro ao verificar cooldown de notificação:', error);
      return true; // Em caso de erro, permitir envio
    }
  }

  /**
   * Envia notificação por email
   */
  private static async sendEmailNotification(
    userId: string,
    type: 'warning' | 'overdue' | 'blocked',
    overdueStatus: OverdueStatus
  ): Promise<boolean> {
    try {
      // Buscar dados do usuário
      const { data: user } = await supabase.auth.getUser();
      if (!user.user?.email) return false;

      // Buscar template de email
      const template = await this.getNotificationTemplate('email', type);
      if (!template) return false;

      // Preparar variáveis do template
      const variables = {
        user_name: user.user.user_metadata?.name || user.user.email,
        days_overdue: overdueStatus.daysPastDue.toString(),
        next_billing_date: PaymentOverdueService.formatDate(overdueStatus.nextBillingDate),
        grace_period_end: PaymentOverdueService.formatDate(overdueStatus.gracePeriodEnd),
        payment_url: `${window.location.origin}/subscription?blocked=true`
      };

      // Substituir variáveis no template
      let emailContent = template.content;
      let emailSubject = template.subject || 'Aviso sobre seu pagamento';

      Object.entries(variables).forEach(([key, value]) => {
        const placeholder = `{{${key}}}`;
        emailContent = emailContent.replace(new RegExp(placeholder, 'g'), value);
        emailSubject = emailSubject.replace(new RegExp(placeholder, 'g'), value);
      });

      // Enviar email via Supabase Edge Function
      const { error } = await supabase.functions.invoke('send-payment-notification', {
        body: {
          to: user.user.email,
          subject: emailSubject,
          content: emailContent,
          type: 'email'
        }
      });

      // Registrar log
      await this.logNotification(userId, 'email', type, error ? 'failed' : 'sent', error?.message);

      return !error;

    } catch (error) {
      console.error('Erro ao enviar email:', error);
      await this.logNotification(userId, 'email', type, 'failed', error instanceof Error ? error.message : 'Erro desconhecido');
      return false;
    }
  }

  /**
   * Envia notificação por SMS
   */
  private static async sendSMSNotification(
    userId: string,
    type: 'warning' | 'overdue' | 'blocked',
    overdueStatus: OverdueStatus
  ): Promise<boolean> {
    try {
      // Buscar telefone do usuário
      const { data: profile } = await supabase
        .from('professionals')
        .select('phone')
        .eq('user_id', userId)
        .single();

      if (!profile?.phone) return false;

      // Buscar template de SMS
      const template = await this.getNotificationTemplate('sms', type);
      if (!template) return false;

      // Preparar variáveis
      const variables = {
        days_overdue: overdueStatus.daysPastDue.toString(),
        grace_period_end: PaymentOverdueService.formatDate(overdueStatus.gracePeriodEnd)
      };

      // Substituir variáveis
      let smsContent = template.content;
      Object.entries(variables).forEach(([key, value]) => {
        smsContent = smsContent.replace(new RegExp(`{{${key}}}`, 'g'), value);
      });

      // Enviar SMS via Supabase Edge Function
      const { error } = await supabase.functions.invoke('send-payment-notification', {
        body: {
          to: profile.phone,
          content: smsContent,
          type: 'sms'
        }
      });

      // Registrar log
      await this.logNotification(userId, 'sms', type, error ? 'failed' : 'sent', error?.message);

      return !error;

    } catch (error) {
      console.error('Erro ao enviar SMS:', error);
      await this.logNotification(userId, 'sms', type, 'failed', error instanceof Error ? error.message : 'Erro desconhecido');
      return false;
    }
  }

  /**
   * Busca template de notificação
   */
  private static async getNotificationTemplate(
    type: 'email' | 'sms',
    trigger: 'warning' | 'overdue' | 'blocked'
  ): Promise<NotificationTemplate | null> {
    try {
      const { data: template } = await supabase
        .from('payment_notification_templates')
        .select('*')
        .eq('type', type)
        .eq('trigger', trigger)
        .eq('is_active', true)
        .single();

      return template;

    } catch (error) {
      console.error('Erro ao buscar template:', error);
      return this.getDefaultTemplate(type, trigger);
    }
  }

  /**
   * Templates padrão caso não existam no banco
   */
  private static getDefaultTemplate(
    type: 'email' | 'sms',
    trigger: 'warning' | 'overdue' | 'blocked'
  ): NotificationTemplate {
    const templates = {
      email: {
        warning: {
          subject: 'Lembrete: Pagamento próximo do vencimento',
          content: `
            <h2>Olá, {{user_name}}!</h2>
            <p>Seu pagamento venceu há {{days_overdue}} dia(s).</p>
            <p>Você tem até {{grace_period_end}} para efetuar o pagamento antes do bloqueio.</p>
            <p><a href="{{payment_url}}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Pagar Agora</a></p>
          `
        },
        overdue: {
          subject: 'URGENTE: Pagamento em atraso',
          content: `
            <h2>Atenção, {{user_name}}!</h2>
            <p>Seu pagamento está em atraso há {{days_overdue}} dias.</p>
            <p><strong>Bloqueio programado para: {{grace_period_end}}</strong></p>
            <p><a href="{{payment_url}}" style="background: #dc3545; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Regularizar Pagamento</a></p>
          `
        },
        blocked: {
          subject: 'Acesso bloqueado por atraso de pagamento',
          content: `
            <h2>{{user_name}}, seu acesso foi bloqueado</h2>
            <p>Devido ao atraso de {{days_overdue}} dias no pagamento, seu acesso foi temporariamente bloqueado.</p>
            <p><a href="{{payment_url}}" style="background: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reativar Acesso</a></p>
          `
        }
      },
      sms: {
        warning: {
          content: 'AgendaLivre: Pagamento venceu há {{days_overdue}} dia(s). Regularize até {{grace_period_end}} para evitar bloqueio.'
        },
        overdue: {
          content: 'AgendaLivre URGENTE: {{days_overdue}} dias em atraso. Bloqueio em {{grace_period_end}}. Pague agora!'
        },
        blocked: {
          content: 'AgendaLivre: Acesso bloqueado após {{days_overdue}} dias de atraso. Regularize seu pagamento para reativar.'
        }
      }
    };

    return {
      id: `default_${type}_${trigger}`,
      type,
      trigger,
      subject: templates[type][trigger].subject,
      content: templates[type][trigger].content,
      variables: ['user_name', 'days_overdue', 'next_billing_date', 'grace_period_end', 'payment_url']
    };
  }

  /**
   * Registra log de notificação
   */
  private static async logNotification(
    userId: string,
    type: 'email' | 'sms',
    trigger: 'warning' | 'overdue' | 'blocked',
    status: 'sent' | 'failed',
    errorMessage?: string
  ): Promise<void> {
    try {
      await supabase
        .from('payment_notification_logs')
        .insert({
          user_id: userId,
          type,
          trigger,
          status,
          sent_at: status === 'sent' ? new Date().toISOString() : null,
          error_message: errorMessage,
          metadata: {
            timestamp: new Date().toISOString(),
            user_agent: navigator.userAgent
          }
        });

    } catch (error) {
      console.error('Erro ao registrar log de notificação:', error);
    }
  }

  /**
   * Busca histórico de notificações do usuário
   */
  static async getNotificationHistory(userId: string): Promise<NotificationLog[]> {
    try {
      const { data: logs } = await supabase
        .from('payment_notification_logs')
        .select('*')
        .eq('user_id', userId)
        .order('sent_at', { ascending: false })
        .limit(50);

      return logs || [];

    } catch (error) {
      console.error('Erro ao buscar histórico de notificações:', error);
      return [];
    }
  }

  /**
   * Agenda verificação automática de notificações
   */
  static scheduleAutomaticNotifications(): void {
    // Verificar a cada 6 horas
    setInterval(async () => {
      try {
        // Buscar usuários com assinaturas ativas
        const { data: users } = await supabase
          .from('subscriptions')
          .select('user_id')
          .eq('status', 'active');

        if (!users) return;

        // Processar notificações para cada usuário
        for (const user of users) {
          await this.processAutomaticNotifications(user.user_id);
          // Aguardar 1 segundo entre usuários para evitar rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

      } catch (error) {
        console.error('Erro na verificação automática de notificações:', error);
      }
    }, 6 * 60 * 60 * 1000); // 6 horas
  }
}