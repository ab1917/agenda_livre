import { supabase } from '@/integrations/supabase/client';
import { addDays, addMonths, differenceInDays, isAfter, isBefore, startOfDay } from 'date-fns';

export interface BillingCycle {
  id: string;
  user_id: string;
  cycle_start: string;
  cycle_end: string;
  billing_date: string;
  status: 'active' | 'pending' | 'overdue' | 'cancelled';
  amount: number;
  currency: string;
  plan_name: string;
  created_at: string;
  updated_at: string;
}

export interface CycleMetrics {
  appointments_used: number;
  appointments_limit: number;
  whatsapp_used: number;
  whatsapp_limit: number;
  usage_percentage: {
    appointments: number;
    whatsapp: number;
  };
  days_remaining: number;
  days_total: number;
  cycle_progress: number;
}

export class BillingCycleManager {
  private static readonly CYCLE_DURATION_DAYS = 30;
  private static readonly GRACE_PERIOD_DAYS = 5;

  /**
   * Obtém o ciclo de cobrança atual do usuário
   */
  static async getCurrentCycle(userId: string): Promise<BillingCycle | null> {
    try {
      const { data: cycle, error } = await supabase
        .from('billing_cycles')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('cycle_start', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao buscar ciclo atual:', error);
        return null;
      }

      return cycle;
    } catch (error) {
      console.error('Erro ao obter ciclo atual:', error);
      return null;
    }
  }

  /**
   * Cria um novo ciclo de cobrança
   */
  static async createNewCycle(
    userId: string, 
    planName: string = 'Plano Básico',
    amount: number = 7990
  ): Promise<BillingCycle | null> {
    try {
      const now = new Date();
      const cycleStart = startOfDay(now);
      const cycleEnd = addDays(cycleStart, this.CYCLE_DURATION_DAYS);
      const billingDate = cycleEnd;

      const cycleData = {
        user_id: userId,
        cycle_start: cycleStart.toISOString(),
        cycle_end: cycleEnd.toISOString(),
        billing_date: billingDate.toISOString(),
        status: 'active' as const,
        amount,
        currency: 'BRL',
        plan_name: planName,
        created_at: now.toISOString(),
        updated_at: now.toISOString()
      };

      const { data: cycle, error } = await supabase
        .from('billing_cycles')
        .insert(cycleData)
        .select()
        .single();

      if (error) {
        console.error('Erro ao criar novo ciclo:', error);
        return null;
      }

      // Atualizar plan_limits com o novo ciclo
      await this.updatePlanLimitsForCycle(userId, cycle);

      return cycle;
    } catch (error) {
      console.error('Erro ao criar ciclo:', error);
      return null;
    }
  }

  /**
   * Renova o ciclo atual (cria próximo ciclo)
   */
  static async renewCycle(userId: string): Promise<BillingCycle | null> {
    try {
      const currentCycle = await this.getCurrentCycle(userId);
      
      if (!currentCycle) {
        return await this.createNewCycle(userId);
      }

      // Marcar ciclo atual como concluído
      await supabase
        .from('billing_cycles')
        .update({ 
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', currentCycle.id);

      // Criar novo ciclo baseado no anterior
      const newCycleStart = new Date(currentCycle.cycle_end);
      const newCycleEnd = addDays(newCycleStart, this.CYCLE_DURATION_DAYS);

      const newCycleData = {
        user_id: userId,
        cycle_start: newCycleStart.toISOString(),
        cycle_end: newCycleEnd.toISOString(),
        billing_date: newCycleEnd.toISOString(),
        status: 'active' as const,
        amount: currentCycle.amount,
        currency: currentCycle.currency,
        plan_name: currentCycle.plan_name,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data: newCycle, error } = await supabase
        .from('billing_cycles')
        .insert(newCycleData)
        .select()
        .single();

      if (error) {
        console.error('Erro ao renovar ciclo:', error);
        return null;
      }

      // Atualizar plan_limits e resetar contadores
      await this.updatePlanLimitsForCycle(userId, newCycle, true);

      return newCycle;
    } catch (error) {
      console.error('Erro ao renovar ciclo:', error);
      return null;
    }
  }

  /**
   * Obtém métricas do ciclo atual
   */
  static async getCycleMetrics(userId: string): Promise<CycleMetrics | null> {
    try {
      const cycle = await this.getCurrentCycle(userId);
      
      if (!cycle) {
        return null;
      }

      // Buscar plan_limits atual
      const { data: planLimits } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!planLimits) {
        return null;
      }

      // Calcular métricas
      const now = new Date();
      const cycleStart = new Date(cycle.cycle_start);
      const cycleEnd = new Date(cycle.cycle_end);
      
      const daysTotal = differenceInDays(cycleEnd, cycleStart);
      const daysRemaining = Math.max(0, differenceInDays(cycleEnd, now));
      const cycleProgress = Math.min(100, ((daysTotal - daysRemaining) / daysTotal) * 100);

      const appointmentsPercentage = planLimits.appointments_limit > 0 
        ? (planLimits.appointments_used / planLimits.appointments_limit) * 100 
        : 0;

      const whatsappPercentage = planLimits.whatsapp_limit > 0 
        ? (planLimits.whatsapp_used / planLimits.whatsapp_limit) * 100 
        : 0;

      return {
        appointments_used: planLimits.appointments_used || 0,
        appointments_limit: planLimits.appointments_limit || 100,
        whatsapp_used: planLimits.whatsapp_used || 0,
        whatsapp_limit: planLimits.whatsapp_limit || 500,
        usage_percentage: {
          appointments: Math.min(100, appointmentsPercentage),
          whatsapp: Math.min(100, whatsappPercentage)
        },
        days_remaining: daysRemaining,
        days_total: daysTotal,
        cycle_progress: cycleProgress
      };
    } catch (error) {
      console.error('Erro ao obter métricas do ciclo:', error);
      return null;
    }
  }

  /**
   * Verifica se o ciclo está vencido
   */
  static async isCycleOverdue(userId: string): Promise<boolean> {
    try {
      const cycle = await this.getCurrentCycle(userId);
      
      if (!cycle) {
        return false;
      }

      const now = new Date();
      const billingDate = new Date(cycle.billing_date);
      
      return isAfter(now, billingDate);
    } catch (error) {
      console.error('Erro ao verificar vencimento do ciclo:', error);
      return false;
    }
  }

  /**
   * Obtém dias em atraso
   */
  static async getDaysOverdue(userId: string): Promise<number> {
    try {
      const cycle = await this.getCurrentCycle(userId);
      
      if (!cycle) {
        return 0;
      }

      const now = new Date();
      const billingDate = new Date(cycle.billing_date);
      
      if (isBefore(now, billingDate)) {
        return 0;
      }

      return differenceInDays(now, billingDate);
    } catch (error) {
      console.error('Erro ao calcular dias em atraso:', error);
      return 0;
    }
  }

  /**
   * Verifica se deve bloquear por atraso
   */
  static async shouldBlockForOverdue(userId: string): Promise<boolean> {
    try {
      const daysOverdue = await this.getDaysOverdue(userId);
      return daysOverdue > this.GRACE_PERIOD_DAYS;
    } catch (error) {
      console.error('Erro ao verificar bloqueio por atraso:', error);
      return false;
    }
  }

  /**
   * Atualiza plan_limits baseado no ciclo
   */
  private static async updatePlanLimitsForCycle(
    userId: string, 
    cycle: BillingCycle, 
    resetCounters: boolean = false
  ): Promise<void> {
    try {
      // Buscar plan_limits existente
      const { data: existingPlanLimits } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const planLimitsData = {
        user_id: userId,
        plan_name: cycle.plan_name,
        appointments_limit: this.getPlanLimits(cycle.plan_name).appointments,
        whatsapp_limit: this.getPlanLimits(cycle.plan_name).whatsapp,
        current_period_start: cycle.cycle_start,
        current_period_end: cycle.cycle_end,
        appointments_used: resetCounters ? 0 : (existingPlanLimits?.appointments_used || 0),
        whatsapp_used: resetCounters ? 0 : (existingPlanLimits?.whatsapp_used || 0),
        updated_at: new Date().toISOString()
      };

      if (existingPlanLimits) {
        await supabase
          .from('plan_limits')
          .update(planLimitsData)
          .eq('id', existingPlanLimits.id);
      } else {
        planLimitsData.created_at = new Date().toISOString();
        await supabase
          .from('plan_limits')
          .insert(planLimitsData);
      }

      // Atualizar subscription também
      await supabase
        .from('subscriptions')
        .update({
          current_period_start: cycle.cycle_start,
          current_period_end: cycle.cycle_end,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

    } catch (error) {
      console.error('Erro ao atualizar plan_limits:', error);
    }
  }

  /**
   * Obtém limites baseados no plano
   */
  private static getPlanLimits(planName: string): { appointments: number; whatsapp: number } {
    const limits = {
      'Plano Básico': { appointments: 100, whatsapp: 500 },
      'Plano Pro': { appointments: 500, whatsapp: 2000 },
      'Plano Premium': { appointments: 1000, whatsapp: 5000 }
    };

    return limits[planName as keyof typeof limits] || limits['Plano Básico'];
  }

  /**
   * Sincroniza uso real com contadores
   */
  static async syncRealUsage(userId: string): Promise<void> {
    try {
      const cycle = await this.getCurrentCycle(userId);
      
      if (!cycle) {
        return;
      }

      const cycleStart = new Date(cycle.cycle_start);
      const cycleEnd = new Date(cycle.cycle_end);

      // Contar agendamentos reais no período
      const { count: appointmentsCount } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('professional_id', userId)
        .gte('created_at', cycleStart.toISOString())
        .lte('created_at', cycleEnd.toISOString());

      // Contar mensagens WhatsApp reais no período
      const { count: whatsappCount } = await supabase
        .from('whatsapp_logs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', cycleStart.toISOString())
        .lte('created_at', cycleEnd.toISOString());

      // Atualizar plan_limits com contadores reais
      await supabase
        .from('plan_limits')
        .update({
          appointments_used: appointmentsCount || 0,
          whatsapp_used: whatsappCount || 0,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

    } catch (error) {
      console.error('Erro ao sincronizar uso real:', error);
    }
  }

  /**
   * Obtém histórico de ciclos do usuário
   */
  static async getCycleHistory(userId: string, limit: number = 12): Promise<BillingCycle[]> {
    try {
      const { data: cycles, error } = await supabase
        .from('billing_cycles')
        .select('*')
        .eq('user_id', userId)
        .order('cycle_start', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Erro ao buscar histórico de ciclos:', error);
        return [];
      }

      return cycles || [];
    } catch (error) {
      console.error('Erro ao obter histórico de ciclos:', error);
      return [];
    }
  }

  /**
   * Força renovação de ciclo (para testes ou correções)
   */
  static async forceRenewal(userId: string): Promise<boolean> {
    try {
      const newCycle = await this.renewCycle(userId);
      return newCycle !== null;
    } catch (error) {
      console.error('Erro ao forçar renovação:', error);
      return false;
    }
  }
}