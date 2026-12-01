import { addMonths, addYears, differenceInDays, parseISO, isValid, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * Interface para informações de ciclo de cobrança
 */
export interface BillingCycleInfo {
  currentPeriodStart: string;
  currentPeriodEnd: string;
  nextBillingDate: string;
  daysRemaining: number;
  formattedEndDate: string;
  isActive: boolean;
}

/**
 * Serviço especializado para cálculos de data de cobrança
 * Lida corretamente com meses de diferentes tamanhos (28, 29, 30, 31 dias)
 */
export class BillingDateService {
  
  /**
   * Calcula a próxima data de cobrança mantendo o mesmo dia do mês
   * Lida com casos especiais como 31 de janeiro -> 28/29 de fevereiro
   */
  static calculateNextBillingDate(
    lastBillingDate: string | Date, 
    billingPeriod: 'monthly' | 'yearly' = 'monthly'
  ): Date {
    const baseDate = typeof lastBillingDate === 'string' ? parseISO(lastBillingDate) : lastBillingDate;
    
    if (!isValid(baseDate)) {
      throw new Error('Data de cobrança inválida');
    }
    
    const originalDay = baseDate.getDate();
    let nextBillingDate = new Date(baseDate);
    
    // Avançar o período
    if (billingPeriod === 'yearly') {
      nextBillingDate = addYears(nextBillingDate, 1);
    } else {
      nextBillingDate = addMonths(nextBillingDate, 1);
    }
    
    // Ajustar para o mesmo dia do mês, lidando com meses de tamanhos diferentes
    nextBillingDate = this.adjustDayForMonth(nextBillingDate, originalDay);
    
    return nextBillingDate;
  }
  
  /**
   * Ajusta o dia para o mês de destino, lidando com casos especiais
   * Exemplos:
   * - 31 de janeiro -> 28 de fevereiro (ano não bissexto)
   * - 31 de janeiro -> 29 de fevereiro (ano bissexto)
   * - 31 de março -> 30 de abril
   */
  static adjustDayForMonth(date: Date, targetDay: number): Date {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    // Obter o último dia do mês de destino
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    
    // Se o dia desejado existe no mês, usar ele
    if (targetDay <= lastDayOfMonth) {
      return new Date(year, month, targetDay);
    }
    
    // Se não existe (ex: 31 de fevereiro), usar o último dia do mês
    return new Date(year, month, lastDayOfMonth);
  }
  
  /**
   * Calcula o período de cobrança atual baseado na data de início
   * Mantém consistência mesmo com meses de tamanhos diferentes
   */
  static calculateCurrentPeriod(
    startDate: string | Date,
    billingPeriod: 'monthly' | 'yearly' = 'monthly'
  ): { start: Date; end: Date } {
    const start = typeof startDate === 'string' ? parseISO(startDate) : startDate;
    
    if (!isValid(start)) {
      throw new Error('Data de início inválida');
    }
    
    const originalDay = start.getDate();
    let end: Date;
    
    if (billingPeriod === 'yearly') {
      end = addYears(start, 1);
    } else {
      end = addMonths(start, 1);
    }
    
    // Ajustar o dia de fim para manter consistência
    end = this.adjustDayForMonth(end, originalDay);
    
    // Subtrair 1 dia para que o período seja exclusivo no final
    // Ex: 15/07 até 14/08 (não 15/08)
    end = new Date(end.getTime() - 24 * 60 * 60 * 1000);
    
    return { start, end };
  }
  
  /**
   * Calcula informações completas do ciclo de cobrança
   * Prioriza dados do plan_limits sobre outras fontes
   */
  static calculateBillingCycle(
    planLimitsData?: any,
    subscriptionData?: any,
    stripePaymentData?: any
  ): BillingCycleInfo {
    let currentPeriodStart: Date;
    let currentPeriodEnd: Date;
    let dataSource = 'fallback';
    
    // 1. PRIORIDADE: Usar plan_limits (fonte mais confiável)
    if (planLimitsData?.current_period_start && planLimitsData?.current_period_end) {
      const startValidation = this.validateDate(planLimitsData.current_period_start);
      const endValidation = this.validateDate(planLimitsData.current_period_end);
      
      if (startValidation.isValid && endValidation.isValid) {
        currentPeriodStart = startValidation.date;
        currentPeriodEnd = endValidation.date;
        dataSource = 'plan_limits';
      }
    }
    
    // 2. FALLBACK: Usar subscription
    if (!currentPeriodStart && subscriptionData?.current_period_start && subscriptionData?.current_period_end) {
      const startValidation = this.validateDate(subscriptionData.current_period_start);
      const endValidation = this.validateDate(subscriptionData.current_period_end);
      
      if (startValidation.isValid && endValidation.isValid) {
        currentPeriodStart = startValidation.date;
        currentPeriodEnd = endValidation.date;
        dataSource = 'subscription';
      }
    }
    
    // 3. ÚLTIMO RECURSO: Usar stripe_payments (pode estar desatualizado)
    if (!currentPeriodStart && stripePaymentData?.period_start && stripePaymentData?.period_end) {
      const startValidation = this.validateDate(stripePaymentData.period_start);
      const endValidation = this.validateDate(stripePaymentData.period_end);
      
      if (startValidation.isValid && endValidation.isValid) {
        currentPeriodStart = startValidation.date;
        currentPeriodEnd = endValidation.date;
        dataSource = 'stripe_payments';
      }
    }
    
    // 4. FALLBACK FINAL: Gerar período baseado na data atual
    if (!currentPeriodStart) {
      const now = new Date();
      const period = this.calculateCurrentPeriod(now);
      currentPeriodStart = period.start;
      currentPeriodEnd = period.end;
      dataSource = 'generated';
    }
    
    // Calcular próxima data de cobrança
    const nextBillingDate = this.calculateNextBillingDate(currentPeriodEnd);
    
    // Calcular dias restantes
    const now = new Date();
    const daysRemaining = Math.max(0, differenceInDays(currentPeriodEnd, now));
    
    // Verificar se o período está ativo
    const isActive = now >= currentPeriodStart && now <= currentPeriodEnd;
    
    // Formatar data para exibição
    const formattedEndDate = format(currentPeriodEnd, "d 'de' MMMM 'de' yyyy", { locale: ptBR });
    
    console.log(`🔍 BillingDateService: Usando dados de '${dataSource}' para calcular ciclo`);
    
    return {
      currentPeriodStart: currentPeriodStart.toISOString(),
      currentPeriodEnd: currentPeriodEnd.toISOString(),
      nextBillingDate: nextBillingDate.toISOString(),
      daysRemaining,
      formattedEndDate,
      isActive
    };
  }
  
  /**
   * Valida uma string de data
   */
  private static validateDate(dateString: string): { isValid: boolean; date: Date } {
    try {
      const date = parseISO(dateString);
      const isValid = date instanceof Date && !isNaN(date.getTime()) && date.getFullYear() > 1970;
      return { isValid, date };
    } catch {
      return { isValid: false, date: new Date() };
    }
  }
  
  /**
   * Testa diferentes cenários de cálculo de data
   * Útil para validar a lógica com meses de diferentes tamanhos
   */
  static testBillingDateLogic(): void {
    console.log('🧪 Testando lógica de data de cobrança...');
    
    const testCases = [
      { date: '2025-01-31', description: '31 de janeiro -> fevereiro' },
      { date: '2025-03-31', description: '31 de março -> abril' },
      { date: '2025-05-31', description: '31 de maio -> junho' },
      { date: '2024-02-29', description: '29 de fevereiro (bissexto) -> março' },
      { date: '2025-02-28', description: '28 de fevereiro -> março' },
      { date: '2025-01-15', description: '15 de janeiro -> fevereiro' },
    ];
    
    testCases.forEach(testCase => {
      try {
        const nextDate = this.calculateNextBillingDate(testCase.date);
        const formatted = format(nextDate, "d 'de' MMMM 'de' yyyy", { locale: ptBR });
        console.log(`✅ ${testCase.description}: ${formatted}`);
      } catch (error) {
        console.log(`❌ ${testCase.description}: Erro - ${error.message}`);
      }
    });
  }
}

/**
 * Instância singleton do serviço
 */
export const billingDateService = BillingDateService;