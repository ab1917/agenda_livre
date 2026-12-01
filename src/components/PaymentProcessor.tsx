import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CreditCard, 
  QrCode, 
  Receipt, 
  Loader2, 
  CheckCircle, 
  AlertCircle,
  DollarSign,
  User,
  Mail,
  Phone
} from 'lucide-react';
import { newPaymentService, PaymentData, PaymentResult } from '@/services/newPaymentService';
import { usePaymentSettings } from '@/hooks/usePaymentSettings';
import { toast } from '@/hooks/use-toast';
import { 
  generateInstallmentOptions as generateInstallmentOptionsWithInterest,
  getInstallmentLabel,
  formatCurrency
} from '@/utils/interestCalculator';

interface PaymentProcessorProps {
  professionalId: string;
  bookingId?: string;
  amount: number;
  description: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  onPaymentSuccess?: (result: PaymentResult) => void;
  onPaymentError?: (error: string) => void;
}

const PaymentProcessor: React.FC<PaymentProcessorProps> = ({
  professionalId,
  bookingId,
  amount,
  description,
  clientName,
  clientEmail,
  clientPhone,
  onPaymentSuccess,
  onPaymentError
}) => {
  const { settings, getActiveProviders, isProviderActive, getProviderSettings } = usePaymentSettings();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [installments, setInstallments] = useState<number>(1);
  const [activeProviders, setActiveProviders] = useState<any[]>([]);

  useEffect(() => {
    const providers = getActiveProviders();
    setActiveProviders(providers);
    
    // Definir método de pagamento padrão baseado nos provedores disponíveis
    if (isProviderActive('pix')) {
      setPaymentMethod('pix');
    } else if (isProviderActive('pagbank')) {
      setPaymentMethod('credit_card');
    } else if (providers.length > 0) {
      // Fallback para outros provedores
      if (providers[0].accepts_credit_card) {
        setPaymentMethod('credit_card');
      } else if (providers[0].accepts_pix) {
        setPaymentMethod('pix');
      } else if (providers[0].accepts_boleto) {
        setPaymentMethod('boleto');
      }
    }
  }, [settings]);

  const handlePayment = async () => {
    if (activeProviders.length === 0) {
      toast({
        title: "Erro",
        description: "Nenhum provedor de pagamento configurado",
        variant: "destructive"
      });
      return;
    }

    if (!paymentMethod) {
      toast({
        title: "Erro",
        description: "Selecione um método de pagamento",
        variant: "destructive"
      });
      return;
    }

    // Determinar qual provedor usar baseado no método de pagamento
    let selectedProvider = null;
    if (paymentMethod === 'pix' && isProviderActive('pix')) {
      selectedProvider = getProviderSettings('pix');
    } else if (paymentMethod === 'credit_card' && isProviderActive('pagbank')) {
      selectedProvider = getProviderSettings('pagbank');
    } else {
      // Fallback para outros provedores
      selectedProvider = activeProviders.find(p => 
        (paymentMethod === 'credit_card' && p.accepts_credit_card) ||
        (paymentMethod === 'pix' && p.accepts_pix) ||
        (paymentMethod === 'boleto' && p.accepts_boleto)
      );
    }

    if (!selectedProvider) {
      toast({
        title: "Erro",
        description: "Provedor não disponível para este método de pagamento",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setPaymentResult(null);

    const paymentData: PaymentData = {
      professionalId,
      amount,
      description,
      clientName,
      clientEmail,
      clientPhone,
      bookingId,
      paymentMethod,
      installments: paymentMethod === 'credit_card' ? installments : 1
    };

    try {
      const result = await newPaymentService.processPayment(paymentData);
      setPaymentResult(result);

      if (result.success) {
        toast({
          title: "Pagamento processado!",
          description: `Pagamento criado com sucesso via ${result.provider}`,
        });
        onPaymentSuccess?.(result);
      } else {
        toast({
          title: "Erro no pagamento",
          description: result.error || "Erro desconhecido",
          variant: "destructive"
        });
        onPaymentError?.(result.error || "Erro desconhecido");
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      toast({
        title: "Erro no pagamento",
        description: errorMessage,
        variant: "destructive"
      });
      onPaymentError?.(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'pix':
        return <QrCode className="w-4 h-4" />;
      case 'pagbank':
        return <CreditCard className="w-4 h-4" />;
      case 'stripe':
        return <DollarSign className="w-4 h-4" />;
      default:
        return <CreditCard className="w-4 h-4" />;
    }
  };

  const getProviderName = (provider: string) => {
    switch (provider) {
      case 'pix':
        return 'PIX';
      case 'pagbank':
        return 'PagBank';
      case 'stripe':
        return 'Stripe';
      default:
        return provider;
    }
  };

  const getPaymentMethodName = (method: string) => {
    switch (method) {
      case 'credit_card':
        return 'Cartão de Crédito';
      case 'pix':
        return 'PIX';
      case 'boleto':
        return 'Boleto';
      default:
        return method;
    }
  };

  const renderInstallmentOptions = () => {
    if (paymentMethod !== 'credit_card') return null;

    // Buscar configurações do PagBank para parcelas
    const pagBankSettings = getProviderSettings('pagbank');
    if (!pagBankSettings) return null;

    const maxInstallments = pagBankSettings.max_installments || 12;
    
    // Configuração de juros do PagBank
    const interestConfig = {
      interestRate: pagBankSettings.interest_rate || 0,
      interestFreeInstallments: pagBankSettings.interest_free_installments || 1,
      applyInterestFromInstallment: pagBankSettings.apply_interest_from_installment || 2
    };
    
    // Usar a nova função de cálculo de juros
    const installmentOptions = generateInstallmentOptionsWithInterest(
      amount,
      maxInstallments,
      interestConfig
    );

    return (
      <div className="space-y-2">
        <Label>Número de Parcelas</Label>
        <Select value={installments.toString()} onValueChange={(value) => setInstallments(parseInt(value))}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione as parcelas" />
          </SelectTrigger>
          <SelectContent>
            {installmentOptions.map((option) => (
              <SelectItem key={option.installments} value={option.installments.toString()}>
                {getInstallmentLabel(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  const renderPaymentMethods = () => {
    if (activeProviders.length === 0) return null;

    const methods = [];
    
    // PIX disponível se o provedor PIX estiver ativo
    if (isProviderActive('pix')) {
      methods.push({ value: 'pix', label: 'PIX', icon: <QrCode className="w-4 h-4" /> });
    }
    
    // Cartão de crédito disponível se o PagBank estiver ativo
    if (isProviderActive('pagbank')) {
      methods.push({ value: 'credit_card', label: 'Cartão de Crédito', icon: <CreditCard className="w-4 h-4" /> });
    }
    
    // Fallback para outros provedores
    activeProviders.forEach(provider => {
      if (provider.provider !== 'pix' && provider.provider !== 'pagbank') {
        if (provider.accepts_credit_card && !methods.find(m => m.value === 'credit_card')) {
          methods.push({ value: 'credit_card', label: 'Cartão de Crédito', icon: <CreditCard className="w-4 h-4" /> });
        }
        if (provider.accepts_pix && !methods.find(m => m.value === 'pix')) {
          methods.push({ value: 'pix', label: 'PIX', icon: <QrCode className="w-4 h-4" /> });
        }
        if (provider.accepts_boleto && !methods.find(m => m.value === 'boleto')) {
          methods.push({ value: 'boleto', label: 'Boleto', icon: <Receipt className="w-4 h-4" /> });
        }
      }
    });

    return (
      <div className="space-y-2">
        <Label>Método de Pagamento</Label>
        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione o método" />
          </SelectTrigger>
          <SelectContent>
            {methods.map((method) => (
              <SelectItem key={method.value} value={method.value}>
                <div className="flex items-center space-x-2">
                  {method.icon}
                  <span>{method.label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  const renderPaymentResult = () => {
    if (!paymentResult) return null;

    if (paymentResult.success) {
      return (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <div className="space-y-2">
              <p className="font-medium">Pagamento processado com sucesso!</p>
              <p>ID do Pagamento: {paymentResult.paymentId}</p>
              <p>Provedor: {getProviderName(paymentResult.provider || '')}</p>
              
              {paymentResult.paymentUrl && (
                <div className="mt-3">
                  <Button 
                    onClick={() => window.open(paymentResult.paymentUrl, '_blank')}
                    className="w-full"
                  >
                    Abrir Link de Pagamento
                  </Button>
                </div>
              )}
              
              {paymentResult.qrCode && (
                <div className="mt-3 text-center">
                  <p className="text-sm mb-2">QR Code PIX:</p>
                  <img 
                    src={paymentResult.qrCode} 
                    alt="QR Code PIX" 
                    className="mx-auto max-w-xs border rounded"
                  />
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      );
    } else {
      return (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <p className="font-medium">Erro no processamento do pagamento</p>
            <p>{paymentResult.error}</p>
          </AlertDescription>
        </Alert>
      );
    }
  };

  if (!activeProvider) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-orange-500" />
            <span>Configuração Necessária</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="border-orange-200 bg-orange-50">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              Nenhum provedor de pagamento está configurado e ativo. 
              Configure suas credenciais de pagamento nas configurações.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5" />
            <span>Processar Pagamento</span>
          </CardTitle>
          <CardDescription>
            Processamento via {getProviderName(activeProvider.provider)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Informações do Pagamento */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <DollarSign className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium">Valor:</span>
                <span className="text-lg font-bold text-green-600">
                  R$ {amount.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Receipt className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium">Descrição:</span>
                <span className="text-sm">{description}</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium">Cliente:</span>
                <span className="text-sm">{clientName}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium">Email:</span>
                <span className="text-sm">{clientEmail}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium">Telefone:</span>
                <span className="text-sm">{clientPhone}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Provedor Ativo */}
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center space-x-2">
              {getProviderIcon(activeProvider.provider)}
              <span className="font-medium">Provedor Ativo:</span>
              <Badge variant="secondary">
                {getProviderName(activeProvider.provider)}
              </Badge>
            </div>
          </div>

          {/* Seleção de Método de Pagamento */}
          {renderPaymentMethods()}

          {/* Seleção de Parcelas */}
          {renderInstallmentOptions()}

          {/* Botão de Processar */}
          <Button 
            onClick={handlePayment}
            disabled={isProcessing || !paymentMethod}
            className="w-full"
            size="lg"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4 mr-2" />
                Processar Pagamento - R$ {amount.toFixed(2)}
              </>
            )}
          </Button>

          {/* Resultado do Pagamento */}
          {renderPaymentResult()}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentProcessor;
