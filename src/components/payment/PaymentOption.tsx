import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CreditCard, QrCode, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { PaymentServiceFactory } from '@/services/payment/PaymentServiceFactory';
import { PaymentRequest, PaymentResponse } from '@/types/payment.types';
import { toast } from '@/hooks/use-toast';
import { supabasePublic } from '@/integrations/supabase/publicClient';

export interface PaymentOptionProps {
  professionalId: string;
  appointmentId?: string;
  amount: number;
  description: string;
  clientData: {
    name: string;
    email: string;
    phone: string;
  };
  onPaymentGenerated?: (paymentData: {
    paymentId: string;
    paymentLink?: string;
    paymentMethod?: string;
    qrCode?: string;
    qrCodeText?: string;
  }) => void;
  onPaymentConfirmed?: (paymentId: string) => void;
  onSkipPayment?: () => void;
  redirectUrl?: string;
}

export function PaymentOption({
  professionalId,
  appointmentId,
  amount,
  description,
  clientData,
  onPaymentGenerated,
  onPaymentConfirmed,
  onSkipPayment,
  redirectUrl
}: PaymentOptionProps) {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [paymentProvider, setPaymentProvider] = useState<string | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<{
    creditCard: boolean;
    pix: boolean;
    boleto: boolean;
    cash: boolean;
  }>({
    creditCard: false,
    pix: false,
    boleto: false,
    cash: true,
  });
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [paymentResponse, setPaymentResponse] = useState<PaymentResponse | null>(null);
  const [pixConfirmed, setPixConfirmed] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Polling para verificar status do pagamento PIX
  useEffect(() => {
    if (paymentResponse?.success && selectedMethod === 'pix' && paymentResponse.paymentId && !pixConfirmed) {
      pollingRef.current = setInterval(async () => {
        try {
          const { data } = await supabasePublic
            .from('payments')
            .select('status, provider_payment_id')
            .eq('id', paymentResponse.paymentId!)
            .single();

          if (data?.status === 'approved' || data?.status === 'paid') {
            clearInterval(pollingRef.current!);
            setPixConfirmed(true);
            toast({
              title: 'Pagamento confirmado!',
              description: 'Seu pagamento PIX foi recebido com sucesso.',
            });
            if (onPaymentConfirmed) {
              console.log('✅ PIX confirmado, chamando onPaymentConfirmed com paymentId:', paymentResponse.paymentId);
              onPaymentConfirmed(paymentResponse.paymentId!);
            }
          }
        } catch (err) {
          // silencioso - continua tentando
        }
      }, 5000); // verifica a cada 5 segundos
    }

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [paymentResponse, selectedMethod, pixConfirmed]);

  useEffect(() => {
    console.log('🚀🚀🚀 PaymentOption MONTADO - Build #80 🚀🚀🚀');
    console.log('Props recebidas:', { 
      professionalId, 
      appointmentId, 
      amount, 
      hasOnSkipPayment: !!onSkipPayment 
    });
    
    async function checkPaymentSettings() {
      setIsLoading(true);
      
      try {
        // Verificar qual provedor de pagamento está configurado para o profissional
        const serviceInfo = await PaymentServiceFactory.getServiceForProfessional(professionalId);
        
        if (serviceInfo) {
          setPaymentProvider(serviceInfo.provider);
          console.log('✅ Provedor encontrado:', serviceInfo.provider);
          
          // Carregar configurações do provedor
          const service = serviceInfo.service;
          const settings = await service.loadSettings(professionalId);
          console.log('Settings:', settings);
          
          if (settings) {
            setPaymentMethods({
              creditCard: settings.acceptsCreditCard,
              pix: settings.acceptsPix,
              boleto: settings.acceptsBoleto,
              cash: settings.acceptsCash ?? true,
            });
            console.log('✅ Payment methods configurados:', {
              creditCard: settings.acceptsCreditCard,
              pix: settings.acceptsPix,
              boleto: settings.acceptsBoleto,
              cash: settings.acceptsCash ?? true,
            });
            
            // Selecionar o primeiro método disponível por padrão
            if (settings.acceptsPix) {
              setSelectedMethod('pix');
              console.log('✅ Método padrão: PIX');
            } else if (settings.acceptsCreditCard) {
              setSelectedMethod('credit_card');
              console.log('✅ Método padrão: Cartão');
            } else if (settings.acceptsBoleto) {
              setSelectedMethod('boleto');
              console.log('✅ Método padrão: Boleto');
            } else if ((settings.acceptsCash ?? true) && onSkipPayment) {
              setSelectedMethod('cash');
              console.log('✅ Método padrão: Cash');
            }
          }
        } else {
          console.log('⚠️  Nenhum provedor configurado');
          setPaymentProvider(null);
          // Se não tem provedor mas tem opção de pular, seleciona ela por padrão
          if (onSkipPayment) {
            setSelectedMethod('cash');
            console.log('✅ Método padrão: Cash (sem provedor)');
          }
        }
      } catch (error) {
        console.error('❌ Erro ao verificar configurações de pagamento:', error);
        toast({
          title: 'Erro',
          description: 'Não foi possível carregar as configurações de pagamento.',
          variant: 'destructive'
        });
      } finally {
        setIsLoading(false);
        console.log('✅ PaymentOption: Carregamento concluído');
      }
    }
    
    checkPaymentSettings();
  }, [professionalId]);

  const handlePaymentMethodSelect = (method: string) => {
    console.log('🔍 PaymentOption: Método selecionado:', method);
    setSelectedMethod(method);
  };

  const handleProcessPayment = async () => {
    if (!selectedMethod || !paymentProvider) return;
    
    setIsProcessing(true);
    
    try {
      // Obter o serviço de pagamento
      const serviceInfo = await PaymentServiceFactory.getServiceForProfessional(professionalId);
      
      if (!serviceInfo) {
        throw new Error('Provedor de pagamento não configurado');
      }
      
      const service = serviceInfo.service;
      
      // Preparar dados do pagamento
      const paymentRequest: PaymentRequest = {
        appointmentId,
        professionalId,
        amount,
        description,
        clientData,
        paymentMethod: selectedMethod as any,
        redirectUrl
      };
      
      // Processar pagamento
      const response = await service.createPayment(paymentRequest);
      setPaymentResponse(response);
      
      // Callback com dados do pagamento
      if (onPaymentGenerated && response.success) {
        onPaymentGenerated({
          paymentId: response.paymentId!,
          paymentLink: response.paymentLink,
          paymentMethod: selectedMethod,
          qrCode: response.qrCode,
          qrCodeText: response.qrCodeText
        });
      }
      
      toast({
        title: 'Pagamento gerado',
        description: selectedMethod === 'pix' 
          ? 'Use o QR Code ou código PIX para realizar o pagamento.' 
          : 'Você será redirecionado para a página de pagamento.',
        variant: 'default'
      });
      
      // Redirecionar para o link de pagamento se não for PIX
      if (response.paymentLink && selectedMethod !== 'pix') {
        window.open(response.paymentLink, '_blank');
      }
    } catch (error) {
      console.error('Erro ao processar pagamento:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível processar o pagamento. Tente novamente.',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2">Carregando opções de pagamento...</span>
        </CardContent>
      </Card>
    );
  }

  // Se o pagamento já foi processado e é PIX, mostrar QR Code
  if (paymentResponse?.success && selectedMethod === 'pix' && paymentResponse.qrCode) {
    if (pixConfirmed) {
      return (
        <Card>
          <CardContent className="flex flex-col items-center py-8">
            <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
            <h3 className="text-xl font-bold text-green-700 mb-2">Pagamento Confirmado!</h3>
            <p className="text-muted-foreground text-center">Seu pagamento PIX foi recebido. Agendamento confirmado.</p>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Pagamento via PIX</CardTitle>
          <CardDescription>Escaneie o QR Code ou copie o código PIX</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center">
          <div className="mb-4">
            <img 
              src={paymentResponse.qrCode} 
              alt="QR Code PIX" 
              className="w-48 h-48 border rounded-md"
            />
          </div>
          
          {paymentResponse.qrCodeText && (
            <div className="w-full">
              <div className="bg-gray-100 p-3 rounded-md text-xs break-all">
                {paymentResponse.qrCodeText}
              </div>
              <Button 
                variant="outline" 
                className="w-full mt-2"
                onClick={() => {
                  navigator.clipboard.writeText(paymentResponse.qrCodeText!);
                  toast({
                    title: 'Código copiado',
                    description: 'O código PIX foi copiado para a área de transferência.',
                    variant: 'default'
                  });
                }}
              >
                Copiar código PIX
              </Button>
            </div>
          )}
          
          <div className="mt-4 text-sm text-center text-muted-foreground">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Aguardando confirmação do pagamento...</span>
            </div>
            <p className="mt-2">Valor: <strong>R$ {amount.toFixed(2)}</strong></p>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          {onSkipPayment && paymentMethods.cash && (
            <>
              <div className="w-full text-center text-sm text-muted-foreground mb-2">
                Não conseguiu pagar via PIX?
              </div>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => {
                  // Limpar polling
                  if (pollingRef.current) {
                    clearInterval(pollingRef.current);
                    pollingRef.current = null;
                  }
                  // Resetar estado
                  setPaymentResponse(null);
                  setSelectedMethod('cash');
                  // Chamar skip payment
                  onSkipPayment();
                }}
              >
                Pagar no Local
              </Button>
            </>
          )}
          <Button 
            variant="ghost" 
            className="w-full"
            onClick={() => {
              // Limpar polling
              if (pollingRef.current) {
                clearInterval(pollingRef.current);
                pollingRef.current = null;
              }
              // Resetar para escolher outro método
              setPaymentResponse(null);
              setSelectedMethod(null);
            }}
          >
            Escolher outro método
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Se não houver provedor de pagamento configurado e não houver opção de pular
  if (!paymentProvider && !onSkipPayment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pagamento</CardTitle>
          <CardDescription>Opções de pagamento</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center mb-4">
            <AlertCircle className="h-5 w-5 text-amber-500 mr-2" />
            <span>Pagamento online não disponível</span>
          </div>
          
          <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-amber-800 text-sm">
            <p>O profissional não configurou pagamento online. Entre em contato com o estabelecimento.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pagamento</CardTitle>
        <CardDescription>Escolha a forma de pagamento</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {!paymentProvider && (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3 mb-4 text-amber-800 text-sm flex items-start">
              <AlertCircle className="h-4 w-4 text-amber-600 mr-2 mt-0.5 flex-shrink-0" />
              <p>Pagamento online indisponível no momento. Utilize a opção "No local".</p>
            </div>
          )}
          
          <div className="grid grid-cols-3 gap-2">
            {paymentMethods.creditCard && (
              <div 
                className={`flex flex-col items-center justify-center p-3 rounded-md border cursor-pointer transition-colors ${
                  selectedMethod === 'credit_card' 
                    ? 'bg-primary/10 border-primary' 
                    : 'hover:bg-gray-100'
                }`}
                onClick={() => handlePaymentMethodSelect('credit_card')}
              >
                <CreditCard className={`h-6 w-6 mb-2 ${selectedMethod === 'credit_card' ? 'text-primary' : ''}`} />
                <span className="text-sm">Cartão</span>
              </div>
            )}
            
            {paymentMethods.pix && (
              <div 
                className={`flex flex-col items-center justify-center p-3 rounded-md border cursor-pointer transition-colors ${
                  selectedMethod === 'pix' 
                    ? 'bg-primary/10 border-primary' 
                    : 'hover:bg-gray-100'
                }`}
                onClick={() => handlePaymentMethodSelect('pix')}
              >
                <QrCode className={`h-6 w-6 mb-2 ${selectedMethod === 'pix' ? 'text-primary' : ''}`} />
                <span className="text-sm">PIX</span>
              </div>
            )}

            {onSkipPayment && paymentMethods.cash && (
              <div 
                className={`flex flex-col items-center justify-center p-3 rounded-md border cursor-pointer transition-colors ${
                  selectedMethod === 'cash' 
                    ? 'bg-primary/10 border-primary' 
                    : 'hover:bg-gray-100'
                }`}
                onClick={() => handlePaymentMethodSelect('cash')}
              >
                <FileText className={`h-6 w-6 mb-2 ${selectedMethod === 'cash' ? 'text-primary' : ''}`} />
                <span className="text-sm">No local</span>
              </div>
            )}
          </div>
          
          <div className="bg-gray-50 p-3 rounded-md">
            <div className="flex justify-between mb-1">
              <span className="text-sm text-gray-600">Valor:</span>
              <span className="font-medium">R$ {amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Método:</span>
              <span className="font-medium">
                {selectedMethod === 'credit_card' && 'Cartão de Crédito'}
                {selectedMethod === 'pix' && 'PIX'}
                {selectedMethod === 'cash' && 'Pagamento no Local'}
                {!selectedMethod && 'Não selecionado'}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col space-y-2">
        <Button 
          className="w-full" 
          disabled={!selectedMethod || isProcessing}
          onClick={() => {
            console.log('🔍 PaymentOption: Botão clicado');
            console.log('🔍 PaymentOption: selectedMethod =', selectedMethod);
            console.log('🔍 PaymentOption: onSkipPayment =', typeof onSkipPayment);
            
            if (selectedMethod === 'cash' && onSkipPayment) {
              console.log('✅ PaymentOption: Chamando onSkipPayment()');
              onSkipPayment();
            } else {
              console.log('✅ PaymentOption: Chamando handleProcessPayment()');
              handleProcessPayment();
            }
          }}
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processando...
            </>
          ) : (
            selectedMethod === 'cash' ? 'Confirmar Agendamento' : 'Pagar agora'
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}