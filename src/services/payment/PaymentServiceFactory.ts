import { PaymentService } from './PaymentService';
import { PagBankService } from './providers/PagBankService';
import { MercadoPagoService } from './providers/MercadoPagoService';
import { PaymentProvider } from '@/types/payment.types';

/**
 * Fábrica para criar instâncias de serviços de pagamento
 * baseado no provedor solicitado
 */
export class PaymentServiceFactory {
  private static instances: Record<string, PaymentService> = {};

  /**
   * Obtém uma instância do serviço de pagamento para o provedor especificado
   * Implementa o padrão Singleton para reutilizar instâncias
   * 
   * @param provider Provedor de pagamento ('pagbank' ou 'mercadopago')
   * @returns Instância do serviço de pagamento
   * @throws Error se o provedor não for suportado
   */
  static getService(provider: PaymentProvider): PaymentService {
    // Se já existe uma instância para este provedor, retorna ela
    if (this.instances[provider]) {
      return this.instances[provider];
    }

    // Cria uma nova instância baseada no provedor
    let service: PaymentService;

    switch (provider) {
      case 'pagbank':
        service = new PagBankService();
        break;
      case 'mercadopago':
        service = new MercadoPagoService();
        break;
      default:
        throw new Error(`Provedor de pagamento não suportado: ${provider}`);
    }

    // Armazena a instância para uso futuro
    this.instances[provider] = service;
    return service;
  }

  /**
   * Verifica qual provedor de pagamento está configurado para um profissional
   * e retorna o serviço correspondente
   * 
   * @param professionalId ID do profissional
   * @returns Instância do serviço de pagamento ou null se nenhum estiver configurado
   */
  static async getServiceForProfessional(professionalId: string): Promise<{
    service: PaymentService;
    provider: PaymentProvider;
  } | null> {
    // Tenta primeiro PagBank
    const pagbankService = this.getService('pagbank');
    if (await pagbankService.isConfigured(professionalId)) {
      return { service: pagbankService, provider: 'pagbank' };
    }

    // Tenta Mercado Pago
    const mercadopagoService = this.getService('mercadopago');
    if (await mercadopagoService.isConfigured(professionalId)) {
      return { service: mercadopagoService, provider: 'mercadopago' };
    }

    // Nenhum serviço configurado
    return null;
  }
}