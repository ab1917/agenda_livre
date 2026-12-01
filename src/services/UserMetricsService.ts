import { supabase } from '@/integrations/supabase/client';

export interface UserMetrics {
  userId: string;
  professionalId: string;
  billingCycle: {
    start: string;
    end: string;
    nextBillingDate: string;
    isActive: boolean;
    daysRemaining: number;
  };
  subscription: {
    status: string;
    planId: string;
    planName: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
  };
  usage: {
    appointments: { used: number; limit: number; percentage: number };
    whatsappMessages: { used: number; limit: number; percentage: number };
    services: { used: number; limit: number; percentage: number };
    clients: { used: number; limit: number; percentage: number };
  };
  lastPayment?: {
    status: string;
    amount: number;
    date: string;
    nextBillingDate: string;
  };
}

export class UserMetricsService {
  /**
   * Busca métricas completas baseadas no ciclo atual (plan_limits mais recente)
   */
  static async getUserMetrics(userId: string): Promise<UserMetrics | null> {
    try {
      // 1. Buscar dados do profissional
      const { data: professional } = await supabase
        .from('professionals')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (!professional) {
        throw new Error('Profissional não encontrado');
      }

      // 2. Buscar plan_limits mais recente (ciclo atual)
      const { data: planLimitsArray } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!planLimitsArray || planLimitsArray.length === 0) {
        throw new Error('Plan limits não encontrado');
      }

      const currentCycle = planLimitsArray[0];

      // 3. Buscar assinatura atual com nome do plano
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('*, plans(code, name)')
        .eq('user_id', userId)
        .single();

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      // 4. Verificar se o período está ativo
      const now = new Date();
      const periodStart = new Date(currentCycle.current_period_start);
      const periodEnd = new Date(currentCycle.current_period_end);
      const isActive = now >= periodStart && now <= periodEnd;
      const daysRemaining = this.getDaysRemaining(currentCycle.current_period_end);

      // 5. Calcular próxima data de cobrança
      const nextBillingDate = new Date(periodEnd);
      nextBillingDate.setDate(nextBillingDate.getDate() + 1);

      // 6. Buscar último pagamento
      const { data: lastPayment } = await supabase
        .from('stripe_payments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // 7. Buscar contagem total de clientes (não há clients_used em plan_limits)
      const { count: clientsCount } = await supabase
        .from('clients')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // 8. Buscar contagem total de serviços
      const { count: servicesCount } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .eq('professional_id', professional.id);

      // AUTO-HEALING: Verificar se o pagamento é mais recente que o ciclo atual e corrigir se necessário
      if (lastPayment && lastPayment.payment_date) {
        const paymentDate = new Date(lastPayment.payment_date);
        const cycleStart = new Date(currentCycle.current_period_start);
        
        // Se a data do pagamento for DEPOIS do início do ciclo registrado (+ margem de erro de 1 dia)
        if (paymentDate > cycleStart && (paymentDate.getTime() - cycleStart.getTime()) > 86400000) {
           console.log('🔄 Detectado pagamento recente fora do ciclo atual. Atualizando ciclo...');
           
           const newStart = lastPayment.payment_date;
           const newEnd = new Date(paymentDate);
           newEnd.setDate(newEnd.getDate() + 30); // 30 dias de ciclo
           
           // Atualizar objetos locais para retorno imediato
           currentCycle.current_period_start = newStart;
           currentCycle.current_period_end = newEnd.toISOString();
           
           // Tentar atualizar no banco (fire and forget)
           supabase.from('plan_limits').update({
             current_period_start: newStart,
             current_period_end: newEnd.toISOString(),
             // Opcional: Resetar contadores se for um novo ciclo
             appointments_used: 0, 
             whatsapp_messages_used: 0
           }).eq('id', currentCycle.id).then(({ error }) => {
             if (error) console.error('Erro ao atualizar ciclo no banco:', error);
             else console.log('✅ Ciclo atualizado com sucesso no banco.');
           });
        }
      }

      return {
        userId,
        professionalId: professional.id,
        billingCycle: {
          start: currentCycle.current_period_start,
          end: currentCycle.current_period_end,
          nextBillingDate: nextBillingDate.toISOString(),
          isActive,
          daysRemaining
        },
        subscription: {
          status: subscription.status,
          planId: subscription.plan_id,
          planName: (subscription.plans as any)?.name || (subscription.plans as any)?.code || '',
          currentPeriodStart: subscription.current_period_start,
          currentPeriodEnd: subscription.current_period_end
        },
        usage: {
          appointments: {
            used: currentCycle.appointments_used || 0,
            limit: currentCycle.appointments_limit || 0,
            percentage: this.calculateUsagePercentage(currentCycle.appointments_used || 0, currentCycle.appointments_limit || 0)
          },
          whatsappMessages: {
            used: currentCycle.whatsapp_messages_used || 0,
            limit: currentCycle.whatsapp_messages_limit || 0,
            percentage: this.calculateUsagePercentage(currentCycle.whatsapp_messages_used || 0, currentCycle.whatsapp_messages_limit || 0)
          },
          services: {
            used: servicesCount || 0,
            limit: currentCycle.services_limit || 0,
            percentage: this.calculateUsagePercentage(servicesCount || 0, currentCycle.services_limit || 0)
          },
          clients: {
            used: clientsCount || 0,
            limit: currentCycle.clients_limit || 0,
            percentage: this.calculateUsagePercentage(clientsCount || 0, currentCycle.clients_limit || 0)
          }
        },
        lastPayment: lastPayment ? {
          status: lastPayment.status,
          amount: lastPayment.amount_cents / 100,
          date: lastPayment.payment_date,
          nextBillingDate: lastPayment.next_billing_date
        } : undefined
      };

    } catch (error) {
      console.error('Erro ao buscar métricas do usuário:', error);
      return null;
    }
  }

  /**
   * Atualiza métricas em tempo real baseado no ciclo atual
   */
  static async updateRealTimeMetrics(userId: string): Promise<boolean> {
    try {
      // 1. Buscar dados do profissional
      const { data: professional } = await supabase
        .from('professionals')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (!professional) return false;

      // 2. Buscar plan_limits mais recente (ciclo atual)
      const { data: planLimitsArray } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!planLimitsArray || planLimitsArray.length === 0) return false;

      const currentCycle = planLimitsArray[0];

      // 3. Verificar se o período está ativo
      const now = new Date();
      const periodStart = new Date(currentCycle.current_period_start);
      const periodEnd = new Date(currentCycle.current_period_end);
      const isActive = now >= periodStart && now <= periodEnd;

      if (!isActive) {
        console.warn('Período não está ativo, não atualizando métricas');
        return false;
      }

      // 4. Calcular métricas reais do período atual
      const periodStartStr = currentCycle.current_period_start.split('T')[0];
      const periodEndStr = currentCycle.current_period_end.split('T')[0] + 'T23:59:59';

      // Agendamentos reais (filtrar dados de teste)
      const { data: appointments } = await supabase
        .from('appointments')
        .select('*')
        .eq('professional_id', professional.id)
        .gte('created_at', periodStartStr)
        .lte('created_at', periodEndStr);

      const realAppointments = appointments?.filter(apt => 
        !apt.client_name?.toLowerCase().includes('test') &&
        !apt.client_email?.toLowerCase().includes('test') &&
        apt.client_name !== 'Cliente Teste' &&
        !apt.client_name?.includes('Cliente 1 -') &&
        !apt.client_name?.includes('Cliente 2 -') &&
        !apt.client_name?.includes('Cliente 3 -') &&
        !apt.client_name?.includes('Cliente 4 -')
      ) || [];

      // Mensagens WhatsApp do período
      const { data: whatsappMessages } = await supabase
        .from('automation_logs')
        .select('*')
        .eq('professional_id', professional.id)
        .eq('status', 'success')
        .gte('created_at', periodStartStr)
        .lte('created_at', periodEndStr);

      // Serviços ativos
      const { data: services } = await supabase
        .from('services')
        .select('*')
        .eq('professional_id', professional.id);

      // Clientes reais
      const { data: clients } = await supabase
        .from('clients')
        .select('*')
        .eq('professional_id', professional.id);

      const realClients = clients?.filter(client => 
        !client.name?.toLowerCase().includes('test') &&
        !client.email?.toLowerCase().includes('test') &&
        client.name !== 'Cliente Teste'
      ) || [];

      // 5. Atualizar plan_limits com métricas atualizadas
      const { error } = await supabase
        .from('plan_limits')
        .update({
          appointments_used: realAppointments.length,
          whatsapp_messages_used: whatsappMessages?.length || 0,
          services_used: services?.length || 0,
          clients_used: realClients.length,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentCycle.id);

      return !error;

    } catch (error) {
      console.error('Erro ao atualizar métricas em tempo real:', error);
      return false;
    }
  }

  /**
   * Verifica se o usuário tem um ciclo ativo
   */
  static async hasActiveCycle(userId: string): Promise<boolean> {
    try {
      const { data: planLimitsArray } = await supabase
        .from('plan_limits')
        .select('current_period_start, current_period_end')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!planLimitsArray || planLimitsArray.length === 0) return false;

      const currentCycle = planLimitsArray[0];
      const now = new Date();
      const periodStart = new Date(currentCycle.current_period_start);
      const periodEnd = new Date(currentCycle.current_period_end);

      return now >= periodStart && now <= periodEnd;
    } catch (error) {
      console.error('Erro ao verificar ciclo ativo:', error);
      return false;
    }
  }

  /**
   * Calcula porcentagem de uso de uma métrica
   */
  static calculateUsagePercentage(used: number, limit: number): number {
    if (limit === 0) return 0;
    return Math.round((used / limit) * 100);
  }

  /**
   * Verifica se o usuário está próximo do limite (>80%)
   */
  static isNearLimit(used: number, limit: number): boolean {
    return this.calculateUsagePercentage(used, limit) > 80;
  }

  /**
   * Verifica se o usuário excedeu o limite
   */
  static isOverLimit(used: number, limit: number): boolean {
    return used > limit;
  }

  /**
   * Formata data para exibição
   */
  static formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('pt-BR');
  }

  /**
   * Calcula dias restantes no período atual
   */
  static getDaysRemaining(endDate: string): number {
    const end = new Date(endDate);
    const now = new Date();
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }

  /**
   * Obtém status do ciclo de cobrança
   */
  static getCycleStatus(startDate: string, endDate: string): 'active' | 'expired' | 'future' {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now < start) return 'future';
    if (now > end) return 'expired';
    return 'active';
  }
}