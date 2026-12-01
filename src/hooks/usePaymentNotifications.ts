import { useState, useEffect } from 'react';
import { PaymentNotificationService, NotificationLog } from '@/services/PaymentNotificationService';
import { useAuth } from '@/contexts/AuthContext';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';

export function usePaymentNotifications() {
  const [notificationHistory, setNotificationHistory] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { isOverdue, isBlocked } = usePaymentStatus();
  const overdueStatus = isOverdue ? { isOverdue: true } : null;

  // Carregar histórico de notificações
  const loadNotificationHistory = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      setError(null);
      
      const history = await PaymentNotificationService.getNotificationHistory(user.id);
      setNotificationHistory(history);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar histórico');
      console.error('Erro ao carregar histórico de notificações:', err);
    } finally {
      setLoading(false);
    }
  };

  // Processar notificações automáticas
  const processAutomaticNotifications = async () => {
    if (!user?.id) return false;

    try {
      const success = await PaymentNotificationService.processAutomaticNotifications(user.id);
      
      if (success) {
        // Recarregar histórico após envio
        await loadNotificationHistory();
      }
      
      return success;
      
    } catch (err) {
      console.error('Erro ao processar notificações automáticas:', err);
      return false;
    }
  };

  // Carregar histórico quando o usuário mudar
  useEffect(() => {
    loadNotificationHistory();
  }, [user?.id]);

  // Processar notificações automáticas quando o status de atraso mudar
  useEffect(() => {
    if (overdueStatus && (isOverdue || isBlocked)) {
      // Aguardar 5 segundos antes de processar para evitar múltiplas chamadas
      const timer = setTimeout(() => {
        processAutomaticNotifications();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [overdueStatus?.daysPastDue, isOverdue, isBlocked]);

  // Estatísticas das notificações
  const getNotificationStats = () => {
    const total = notificationHistory.length;
    const sent = notificationHistory.filter(n => n.status === 'sent').length;
    const failed = notificationHistory.filter(n => n.status === 'failed').length;
    const byType = {
      email: notificationHistory.filter(n => n.type === 'email').length,
      sms: notificationHistory.filter(n => n.type === 'sms').length,
      whatsapp: notificationHistory.filter(n => n.type === 'whatsapp').length
    };
    const byTrigger = {
      warning: notificationHistory.filter(n => n.trigger === 'warning').length,
      overdue: notificationHistory.filter(n => n.trigger === 'overdue').length,
      blocked: notificationHistory.filter(n => n.trigger === 'blocked').length
    };

    return {
      total,
      sent,
      failed,
      successRate: total > 0 ? (sent / total) * 100 : 0,
      byType,
      byTrigger
    };
  };

  // Última notificação por tipo
  const getLastNotificationByTrigger = (trigger: 'warning' | 'overdue' | 'blocked') => {
    return notificationHistory
      .filter(n => n.trigger === trigger && n.status === 'sent')
      .sort((a, b) => new Date(b.sent_at || 0).getTime() - new Date(a.sent_at || 0).getTime())[0];
  };

  // Verificar se pode enviar notificação (cooldown de 24h)
  const canSendNotification = (trigger: 'warning' | 'overdue' | 'blocked') => {
    const lastNotification = getLastNotificationByTrigger(trigger);
    
    if (!lastNotification?.sent_at) return true;

    const lastSent = new Date(lastNotification.sent_at);
    const now = new Date();
    const hoursDiff = (now.getTime() - lastSent.getTime()) / (1000 * 60 * 60);

    return hoursDiff >= 24; // 24 horas de cooldown
  };

  return {
    notificationHistory,
    loading,
    error,
    loadNotificationHistory,
    processAutomaticNotifications,
    getNotificationStats,
    getLastNotificationByTrigger,
    canSendNotification,
    
    // Estados derivados
    stats: getNotificationStats(),
    hasNotifications: notificationHistory.length > 0,
    lastWarning: getLastNotificationByTrigger('warning'),
    lastOverdue: getLastNotificationByTrigger('overdue'),
    lastBlocked: getLastNotificationByTrigger('blocked')
  };
}