import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, CheckCircle, CreditCard } from 'lucide-react';
import { safeSupabaseCall } from '../utils/networkUtils';

interface MercadoPagoCheckoutProps {
  amount: number;
  description: string;
  clientName: string;
  clientEmail?: string;
  clientPhone: string;
  bookingId: string;
  professionalId: string;
  paymentMethod?: 'pix' | 'credit_card';
  installments?: number;
  onPaymentSuccess: (paymentData: any) => void;
  onPaymentError: (error: string) => void;
  onBack?: () => void;
}

interface PaymentFormData {
  token: string;
  issuer_id: string;
  payment_method_id: string;
  transaction_amount: number;
  installments: number;
  description: string;
  payer: {
    email: string;
    identification: {
      type: string;
      number: string;
    };
  };
}

const MercadoPagoCheckout: React.FC<MercadoPagoCheckoutProps> = ({
  amount,
  description,
  clientName,
  clientEmail,
  clientPhone,
  bookingId,
  professionalId,
  paymentMethod,
  installments,
  onPaymentSuccess,
  onPaymentError,
  onBack
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mpInstance, setMpInstance] = useState<any>(null);
  const [brickController, setBrickController] = useState<any>(null);
  const paymentBrickRef = useRef<HTMLDivElement>(null);

  // Carregar SDK do Mercado Pago
  useEffect(() => {
    const loadMercadoPagoSDK = () => {
      return new Promise((resolve, reject) => {
        if (window.MercadoPago) {
          resolve(window.MercadoPago);
          return;
        }

        const script = document.createElement('script');
        script.src = 'https://sdk.mercadopago.com/js/v2';
        script.onload = () => resolve(window.MercadoPago);
        script.onerror = () => reject(new Error('Falha ao carregar SDK do Mercado Pago'));
        document.head.appendChild(script);
      });
    };

    const initializeMercadoPago = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Buscar configurações do Mercado Pago
        const { supabase } = await import('../supabaseClient');

        const { data: settings, error } = await safeSupabaseCall(
          () => supabase
            .from('payment_settings')
            .select('id, professional_id, provider, public_key, is_active, created_at, updated_at')
            .eq('professional_id', professionalId)
            .eq('provider', 'mercadopago')
            .eq('is_active', true)
            .maybeSingle()
        );

        if (error) {
          throw new Error(error.message);
        }

        if (!settings) {
          throw new Error('Configurações do Mercado Pago não encontradas');
        }

        // Carregar SDK
        await loadMercadoPagoSDK();
        
        // Inicializar Mercado Pago
        const mp = new window.MercadoPago(settings.public_key, {
          locale: 'pt-BR'
        });
        
        setMpInstance(mp);
        
        // Renderizar Payment Brick
        await renderPaymentBrick(mp, settings);
        
      } catch (err) {
        console.error('Erro ao inicializar Mercado Pago:', err);
        setError(err instanceof Error ? err.message : 'Erro ao carregar checkout');
      } finally {
        setIsLoading(false);
      }
    };

    initializeMercadoPago();

    // Cleanup
    return () => {
      if (brickController) {
        brickController.unmount();
      }
    };
  }, [professionalId, bookingId]);

  const renderPaymentBrick = async (mp: any, settings: any) => {
    if (!paymentBrickRef.current) return;

    const bricksBuilder = mp.bricks();
    
    // Configurar métodos de pagamento baseado na seleção
    const getPaymentMethodsConfig = () => {
      const baseConfig = {
        maxInstallments: installments || settings.max_installments || 12,
      };

      if (paymentMethod === 'pix') {
        return {
          ...baseConfig,
          creditCard: [],
          debitCard: [],
          ticket: [],
          bankTransfer: 'all',
          mercadoPago: 'all', // Permite saldo em conta que pode funcionar como Pix/Dinheiro
        };
      }

      if (paymentMethod === 'credit_card') {
        return {
          ...baseConfig,
          creditCard: 'all',
          debitCard: [], // Remove débito se selecionou crédito
          ticket: [],
          bankTransfer: [],
          mercadoPago: [],
        };
      }

      // Default fallback (se não houver seleção específica, mas respeitando a regra de apenas Pix e Cartão)
      return {
        ...baseConfig,
        creditCard: 'all',
        debitCard: [], // Remove débito por padrão para simplificar
        ticket: [], // Remove boleto permanentemente
        bankTransfer: 'all',
        mercadoPago: 'all',
      };
    };

    const brickSettings = {
      initialization: {
        amount: amount,
        payer: {
          email: clientEmail || `${clientPhone}@agendalivre.app`,
        },
      },
      customization: {
        visual: {
          style: {
            theme: 'default',
          },
        },
        paymentMethods: getPaymentMethodsConfig(),
      },
      callbacks: {
        onSubmit: async (formData: PaymentFormData) => {
          return handlePaymentSubmit(formData);
        },
        onReady: () => {
          console.log('Payment Brick carregado');
        },
        onError: (error: any) => {
          console.error('Erro no Payment Brick:', error);
          setError('Erro no formulário de pagamento');
        },
      },
    };

    try {
      const controller = await bricksBuilder.create(
        'payment',
        'payment-brick-container',
        brickSettings
      );
      setBrickController(controller);
    } catch (error) {
      console.error('Erro ao criar Payment Brick:', error);
      setError('Erro ao carregar formulário de pagamento');
    }
  };

  const handlePaymentSubmit = async (formData: PaymentFormData) => {
    try {
      setIsProcessing(true);
      setError(null);

      // Processar pagamento via função Supabase
      const { supabase } = await import('../supabaseClient');

      const { data, error } = await supabase.functions.invoke('payments-process', {
        body: {
          ...formData,
          amount,
          description,
          clientName,
          clientPhone,
          bookingId,
          professionalId,
          external_reference: bookingId,
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data.success) {
        throw new Error(data.error || 'Erro ao processar pagamento');
      }

      onPaymentSuccess({
        success: true,
        paymentId: data.paymentId,
        paymentLink: null
      });
      
    } catch (error) {
      console.error('Erro ao processar pagamento:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro ao processar pagamento';
      setError(errorMessage);
      onPaymentError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  if (isLoading) {
    return (
      <Card className="border-2 border-green-200 bg-green-50">
        <CardContent className="p-6">
          <div className="flex items-center justify-center space-x-2">
            <Clock className="w-5 h-5 text-green-600 animate-spin" />
            <span className="text-green-800">Carregando checkout...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-2 border-red-200 bg-red-50">
        <CardContent className="p-6">
          <Alert className="border-red-200 bg-red-50">
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
          {onBack && (
            <Button 
              onClick={onBack}
              variant="outline"
              className="mt-4 w-full"
            >
              Voltar
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center space-x-2 mb-2">
          <CreditCard className="w-6 h-6 text-green-600" />
          <h3 className="text-xl font-semibold text-green-800">Finalizar Pagamento</h3>
        </div>
        <p className="text-gray-600 text-sm">
          Complete os dados abaixo para finalizar seu agendamento
        </p>
      </div>

      {/* Resumo do Pagamento */}
      <Card className="border-2 border-green-200 bg-green-50">
        <CardContent className="p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-green-700 font-medium">Serviço:</span>
            <span className="text-green-800">{description}</span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-green-700 font-medium">Cliente:</span>
            <span className="text-green-800">{clientName}</span>
          </div>
          <div className="border-t border-green-200 pt-2 flex justify-between items-center">
            <span className="text-green-700 font-medium">Total:</span>
            <span className="text-2xl font-bold text-green-800">{formatPrice(amount)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Payment Brick Container */}
      <Card className="border-2 border-gray-200">
        <CardContent className="p-4">
          <div 
            id="payment-brick-container" 
            ref={paymentBrickRef}
            className={isProcessing ? 'pointer-events-none opacity-50' : ''}
          />
          
          {isProcessing && (
            <div className="flex items-center justify-center space-x-2 mt-4 p-4 bg-green-50 rounded">
              <Clock className="w-5 h-5 text-green-600 animate-spin" />
              <span className="text-green-800">Processando pagamento...</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botão Voltar */}
      {onBack && (
        <Button 
          onClick={onBack}
          variant="outline"
          className="w-full border-gray-300 text-gray-700 hover:bg-gray-100"
          disabled={isProcessing}
        >
          Voltar para opções de pagamento
        </Button>
      )}

      {/* Informações de Segurança */}
      <div className="text-center">
        <div className="flex items-center justify-center space-x-2 mb-2">
          <CheckCircle className="w-4 h-4 text-green-600" />
          <span className="text-sm text-green-700 font-medium">Pagamento 100% Seguro</span>
        </div>
        <p className="text-xs text-gray-500">
          Seus dados são protegidos pelo Mercado Pago com certificação PCI DSS
        </p>
      </div>
    </div>
  );
};

// Declaração de tipos para o SDK do Mercado Pago
declare global {
  interface Window {
    MercadoPago: any;
  }
}

export default MercadoPagoCheckout;
