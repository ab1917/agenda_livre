/**
 * Utilitários para cálculo de juros em parcelamentos
 */

export interface InstallmentOption {
  installments: number;
  installmentValue: number;
  totalValue: number;
  hasInterest: boolean;
  interestRate?: number;
}

export interface InterestConfig {
  interestRate: number; // Taxa mensal em porcentagem
  interestFreeInstallments: number; // Número de parcelas sem juros
  applyInterestFromInstallment: number; // A partir de qual parcela aplicar juros
}

/**
 * Calcula o valor da parcela com juros compostos
 * @param principal Valor principal
 * @param monthlyRate Taxa mensal (em decimal, ex: 0.0299 para 2.99%)
 * @param installments Número de parcelas
 * @returns Valor da parcela
 */
export function calculateInstallmentWithInterest(
  principal: number,
  monthlyRate: number,
  installments: number
): number {
  if (monthlyRate === 0 || installments === 1) {
    return principal / installments;
  }

  // Fórmula de juros compostos para parcelas fixas (Sistema Price)
  const factor = Math.pow(1 + monthlyRate, installments);
  const installmentValue = principal * (monthlyRate * factor) / (factor - 1);
  
  return installmentValue;
}

/**
 * Calcula o valor total com juros
 * @param installmentValue Valor da parcela
 * @param installments Número de parcelas
 * @returns Valor total
 */
export function calculateTotalWithInterest(
  installmentValue: number,
  installments: number
): number {
  return installmentValue * installments;
}

/**
 * Gera opções de parcelamento com configuração de juros
 * @param amount Valor base
 * @param maxInstallments Número máximo de parcelas
 * @param interestConfig Configuração de juros
 * @returns Array de opções de parcelamento
 */
export function generateInstallmentOptions(
  amount: number,
  maxInstallments: number,
  interestConfig: InterestConfig
): InstallmentOption[] {
  const options: InstallmentOption[] = [];
  const monthlyRate = interestConfig.interestRate / 100; // Converter porcentagem para decimal

  for (let i = 1; i <= maxInstallments; i++) {
    const hasInterest = i >= interestConfig.applyInterestFromInstallment;
    
    let installmentValue: number;
    let totalValue: number;

    if (hasInterest && monthlyRate > 0) {
      // Aplicar juros compostos
      installmentValue = calculateInstallmentWithInterest(amount, monthlyRate, i);
      totalValue = calculateTotalWithInterest(installmentValue, i);
    } else {
      // Sem juros
      installmentValue = amount / i;
      totalValue = amount;
    }

    options.push({
      installments: i,
      installmentValue: Math.round(installmentValue * 100) / 100, // Arredondar para 2 casas decimais
      totalValue: Math.round(totalValue * 100) / 100,
      hasInterest,
      interestRate: hasInterest ? interestConfig.interestRate : undefined
    });
  }

  return options;
}

/**
 * Formata o valor monetário para exibição
 * @param value Valor numérico
 * @returns String formatada em Real brasileiro
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

/**
 * Gera o texto descritivo para uma opção de parcelamento
 * @param option Opção de parcelamento
 * @returns String descritiva
 */
export function getInstallmentLabel(option: InstallmentOption): string {
  if (option.installments === 1) {
    return `À vista - ${formatCurrency(option.totalValue)}`;
  }

  const baseLabel = `${option.installments}x de ${formatCurrency(option.installmentValue)}`;
  
  if (option.hasInterest) {
    const interestText = option.interestRate ? ` (${option.interestRate}% a.m.)` : ' com juros';
    const totalText = option.totalValue > option.installmentValue * option.installments 
      ? ` - Total: ${formatCurrency(option.totalValue)}` 
      : '';
    return `${baseLabel}${interestText}${totalText}`;
  } else {
    return `${baseLabel} sem juros`;
  }
}

/**
 * Calcula a economia ou custo adicional do parcelamento
 * @param originalAmount Valor original
 * @param option Opção de parcelamento
 * @returns Diferença (positiva = custo adicional, negativa = economia)
 */
export function calculateInterestDifference(
  originalAmount: number,
  option: InstallmentOption
): number {
  return option.totalValue - originalAmount;
}