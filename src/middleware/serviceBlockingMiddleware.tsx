import React from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export interface ServiceBlockDetails {
  allowed: boolean;
  blocked: boolean;
  reason: string | null;
  days_overdue: number;
  blocked_since: string | null;
  subscription_status: string;
  service_type: string;
  message: string;
}

export type ServiceType = 'appointment' | 'service' | 'payment' | 'whatsapp';

/**
 * Middleware para verificar se o usuário pode criar agendamentos
 * Verifica tanto limites de uso quanto atraso de pagamento
 * @param userId ID do usuário
 * @returns true se permitido, false se bloqueado
 */
export async function canCreateAppointment(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('can_create_appointment', {
      p_user_id: userId
    });

    if (error) {
      console.error('Erro ao verificar limite de agendamentos:', error);
      // Em caso de erro, permitir por segurança (não bloquear cliente)
      return true;
    }

    if (!data) {
      toast.error(
        'Limite de agendamentos atingido para seu plano. Faça upgrade para continuar.',
        { duration: 6000 }
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('Erro ao verificar limite de agendamentos:', error);
    return true; // Permitir em caso de erro
  }
}

/**
 * Middleware para verificar se o usuário pode criar serviços
 * Verifica tanto limites de uso quanto atraso de pagamento
 * @param userId ID do usuário
 * @returns true se permitido, false se bloqueado
 */
export async function canCreateService(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('can_create_service', {
      p_user_id: userId
    });

    if (error) {
      console.error('Erro ao verificar limite de serviços:', error);
      return true; // Permitir em caso de erro
    }

    if (!data) {
      toast.error(
        'Limite de serviços atingido para seu plano. Faça upgrade para continuar.',
        { duration: 6000 }
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('Erro ao verificar limite de serviços:', error);
    return true;
  }
}

/**
 * Middleware para verificar se o usuário pode processar pagamentos
 * Verifica tanto limites de uso quanto atraso de pagamento
 * @param userId ID do usuário
 * @returns true se permitido, false se bloqueado
 */
export async function canProcessPayment(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('can_process_payment', {
      p_user_id: userId
    });

    if (error) {
      console.error('Erro ao verificar limite de pagamentos:', error);
      return true; // Permitir em caso de erro
    }

    if (!data) {
      toast.error(
        'Limite de pagamentos atingido para seu plano. Faça upgrade para continuar.',
        { duration: 6000 }
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('Erro ao verificar limite de pagamentos:', error);
    return true;
  }
}

/**
 * Middleware para verificar se o usuário pode enviar mensagens WhatsApp
 * Verifica tanto limites de uso quanto atraso de pagamento
 * @param userId ID do usuário
 * @returns true se permitido, false se bloqueado
 */
export async function canSendWhatsAppMessage(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('can_send_whatsapp_message', {
      p_user_id: userId
    });

    if (error) {
      console.error('Erro ao verificar limite de WhatsApp:', error);
      return true; // Permitir em caso de erro
    }

    if (!data) {
      toast.error(
        'Limite de mensagens WhatsApp atingido para seu plano. Faça upgrade para continuar.',
        { duration: 6000 }
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('Erro ao verificar limite de WhatsApp:', error);
    return true;
  }
}

/**
 * Obtém status completo dos limites do plano do usuário
 * @param userId ID do usuário
 * @returns JSON com status de todos os limites
 */
export async function getPlanLimitsStatus(userId: string) {
  try {
    const { data, error } = await supabase.rpc('get_plan_limits_status', {
      p_user_id: userId
    });

    if (error) {
      console.error('Erro ao obter status dos limites:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Erro ao obter status dos limites:', error);
    return null;
  }
}

/**
 * Hook personalizado para verificar status de limites em tempo real
 * @param userId ID do usuário
 * @returns Objeto com status de limites e função de revalidação
 */
export function usePlanLimits(userId: string | null) {
  const [limitsStatus, setLimitsStatus] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);

  const checkLimits = React.useCallback(async () => {
    if (!userId) {
      setLimitsStatus(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const status = await getPlanLimitsStatus(userId);
      setLimitsStatus(status);
    } catch (error) {
      console.error('Erro ao verificar limites:', error);
      setLimitsStatus(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  React.useEffect(() => {
    checkLimits();
  }, [checkLimits]);

  return {
    limitsStatus,
    loading,
    revalidate: checkLimits,
    canCreateAppointment: limitsStatus?.appointments?.can_create || false,
    canCreateService: limitsStatus?.services?.can_create || false,
    canProcessPayment: limitsStatus?.payments?.can_process || false,
    canSendWhatsApp: limitsStatus?.whatsapp?.can_send || false
  };
}

/**
 * Componente de alerta para mostrar status de limites
 */
export function PlanLimitsAlert({ 
  userId, 
  serviceType, 
  className = '' 
}: { 
  userId: string | null;
  serviceType: ServiceType;
  className?: string;
}) {
  const { limitsStatus, loading } = usePlanLimits(userId);

  if (loading || !limitsStatus) {
    return null;
  }

  const getServiceData = () => {
    switch (serviceType) {
      case 'appointment':
        return {
          name: 'Agendamentos',
          data: limitsStatus.appointments,
          canUse: limitsStatus.appointments?.can_create
        };
      case 'service':
        return {
          name: 'Serviços',
          data: limitsStatus.services,
          canUse: limitsStatus.services?.can_create
        };
      case 'payment':
        return {
          name: 'Pagamentos',
          data: limitsStatus.payments,
          canUse: limitsStatus.payments?.can_process
        };
      case 'whatsapp':
        return {
          name: 'Mensagens WhatsApp',
          data: limitsStatus.whatsapp,
          canUse: limitsStatus.whatsapp?.can_send
        };
      default:
        return null;
    }
  };

  const serviceData = getServiceData();
  
  if (!serviceData || serviceData.canUse) {
    return null; // Não mostrar alerta se pode usar
  }

  return (
    <div className={`bg-yellow-50 border border-yellow-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium text-yellow-800">
            Limite de {serviceData.name} Atingido
          </h3>
          <div className="mt-2 text-sm text-yellow-700">
            <p>
              Você usou {serviceData.data?.used} de {serviceData.data?.limit} {serviceData.name.toLowerCase()} disponíveis no seu plano.
            </p>
          </div>
          <div className="mt-3">
            <button
              type="button"
              className="bg-yellow-100 px-3 py-2 rounded-md text-sm font-medium text-yellow-800 hover:bg-yellow-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
              onClick={() => {
                window.location.href = '/app/subscription';
              }}
            >
              Fazer Upgrade do Plano
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default {
  canCreateAppointment,
  canCreateService,
  canProcessPayment,
  canSendWhatsAppMessage,
  getPlanLimitsStatus,
  usePlanLimits,
  PlanLimitsAlert
};