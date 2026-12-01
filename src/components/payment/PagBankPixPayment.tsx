import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  CreditCard, 
  Smartphone, 
  ExternalLink, 
  ArrowLeft, 
  Shield, 
  Clock,
  Copy,
  Check,
  RefreshCw
} from 'lucide-react';
import { newPaymentService, type PaymentResult } from '../../services/newPaymentService';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface PagBankPixPaymentProps {
  amount: number;
  description: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  professionalId: string;
  bookingId?: string;
  paymentMethod: 'pix' | 'credit_card';
  installments?: number;
  onPaymentSuccess?: (paymentId: string) => void;
  onPaymentError?: (error: string) => void;
  onBack?: () => void;
}

interface PixData {
  qrCode: string;
  qrCodeText: string;
  paymentId: string;
  expirationDate: string;
}

const PagBankPixPayment: React.FC<PagBankPixPaymentProps> = ({
  amount,
  description,
  clientName,
  clientEmail,
  clientPhone,
  professionalId,
  bookingId,
  paymentMethod,
  installments = 1,
  onPaymentSuccess,
  onPaymentError,
  onBack
}) => {
  const [selectedInstallments, setSelectedInstallments] = useState(installments);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  
  // Estados para PIX
  const [pixData, setPixData] = useState<PixData | null>(null);
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [checkingPayment, setCheckingPayment] = useState(false);
  
  // Estados para cartão
  const [paymentData, setPaymentData] = useState<PaymentResult | null>(null);
  
  const { toast } = useToast();
  const maxInstallments = 12;

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const calculateInstallmentValue = (total: number, installments: number): number => {
    return total / installments;
  };

  const formatTime = (milliseconds: number): string => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Timer para PIX
  useEffect(() => {
    if (!pixData) return;

    const expirationTime = new Date(pixData.expirationDate).getTime();
    const updateTimer = () => {
      const now = Date.now();
      const remaining = Math.max(0, expirationTime - now);
      setTimeLeft(remaining);

      if (remaining === 0) {
        setError('PIX expirado. Gere um novo código.');
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [pixData]);

  // Verificar status do pagamento PIX
  useEffect(() => {
    if (!pixData || paymentMethod !== 'pix') return;

    const checkPayment = async () => {
      try {
        setCheckingPayment(true);
        const status = await newPaymentService.checkPaymentStatus(pixData.paymentId);
        
        if (status.paid) {
          onPaymentSuccess?.(pixData.paymentId);
        }
      } catch (error) {
        console.error('Erro ao verificar pagamento PIX:', error);
      } finally {
        setCheckingPayment(false);
      }
    };

    const interval = setInterval(checkPayment, 5000);
    return () => clearInterval(interval);
  }, [pixData, paymentMethod, onPaymentSuccess]);

  const generatePixPayment = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await newPaymentService.generatePixPayment({
        professionalId,
        amount,
        description,
        clientName,
        clientEmail,
        clientPhone,
        bookingId,
        paymentMethod: 'pix'
      });

      setPixData(result);
      toast({
        title: "PIX gerado com sucesso!",
        description: "Use o QR Code ou copie o código PIX para realizar o pagamento.",
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao gerar PIX';
      setError(errorMessage);
      onPaymentError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const generateCreditCardPayment = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await newPaymentService.processPayment({
        professionalId,
        amount,
        description,
        clientName,
        clientEmail,
        clientPhone,
        bookingId,
        paymentMethod: 'credit_card',
        installments: selectedInstallments
      });

      if (result.success && result.paymentUrl) {
        setPaymentData(result);
        toast({
          title: "Pagamento gerado!",
          description: "Clique no botão abaixo para ir ao PagBank.",
        });
      } else {
        throw new Error(result.error || 'Erro ao gerar pagamento');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao processar pagamento';
      setError(errorMessage);
      onPaymentError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleRedirectToPayment = () => {
    if (!paymentData?.paymentUrl) return;

    setRedirecting(true);
    
    const paymentWindow = window.open(paymentData.paymentUrl, '_blank');
    
    if (!paymentWindow) {
      window.location.href = paymentData.paymentUrl;
      return;
    }

    const checkClosed = setInterval(() => {
      if (paymentWindow.closed) {
        clearInterval(checkClosed);
        setRedirecting(false);
        checkCreditCardPaymentStatus();
      }
    }, 1000);

    setTimeout(() => {
      clearInterval(checkClosed);
      setRedirecting(false);
    }, 30 * 60 * 1000);
  };

  const checkCreditCardPaymentStatus = async () => {
    if (!paymentData?.paymentId) return;

    try {
      const status = await newPaymentService.checkPaymentStatus(paymentData.paymentId);
      
      if (status.paid) {
        onPaymentSuccess?.(paymentData.paymentId);
      }
    } catch (error) {
      console.error('Erro ao verificar status do pagamento:', error);
    }
  };

  const copyPixCode = async () => {
    if (!pixData) return;

    try {
      await navigator.clipboard.writeText(pixData.qrCodeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Código copiado!",
        description: "Cole no seu app de banco para pagar.",
      });
    } catch (error) {
      console.error('Erro ao copiar código PIX:', error);
    }
  };

  const generateInstallmentOptions = () => {
    const options = [];
    for (let i = 1; i <= maxInstallments; i++) {
      const installmentValue = calculateInstallmentValue(amount, i);
      options.push({
        value: i,
        label: i === 1 
          ? `À vista - ${formatCurrency(amount)}`
          : `${i}x de ${formatCurrency(installmentValue)} sem juros`
      });
    }
    return options;
  };

  const handleGenerate = () => {
    if (paymentMethod === 'pix') {
      generatePixPayment();
    } else {
      generateCreditCardPayment();
    }
  };

  // Auto-gerar pagamento quando o componente carrega
  useEffect(() => {
    if (paymentMethod === 'pix') {
      generatePixPayment();
    } else {
      generateCreditCardPayment();
    }
  }, [paymentMethod, selectedInstallments]);

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center space-x-2 text-red-600 mb-4">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <span className="font-medium">Erro no pagamento</span>
        </div>
        <p className="text-red-700 mb-4">{error}</p>
        <div className="flex space-x-3">
          <Button
            onClick={handleGenerate}
            className="bg-red-600 hover:bg-red-700"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Tentar novamente
          </Button>
          {onBack && (
            <Button
              onClick={onBack}
              variant="outline"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Pagamento via PagBank
        </h3>
        <p className="text-3xl font-bold text-blue-600">
          {formatCurrency(amount)}
        </p>
      </div>

      {/* Opções de parcelamento para cartão */}
      {paymentMethod === 'credit_card' && (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Parcelamento:</label>
              <Select value={selectedInstallments.toString()} onValueChange={(value) => setSelectedInstallments(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {generateInstallmentOptions().map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conteúdo do PIX */}
      {paymentMethod === 'pix' && pixData && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="text-center">
              <h4 className="font-medium text-green-800 mb-3">Pague com PIX</h4>
              
              {/* Timer */}
              <div className="flex items-center justify-center space-x-2 text-sm mb-4">
                <Clock className="w-4 h-4 text-gray-500" />
                <span className={`font-medium ${
                  timeLeft === 0 ? 'text-red-600' : timeLeft < 300000 ? 'text-orange-600' : 'text-gray-600'
                }`}>
                  {timeLeft === 0 ? 'Expirado' : `Expira em ${formatTime(timeLeft)}`}
                </span>
                {checkingPayment && (
                  <div className="flex items-center space-x-1 text-blue-600">
                    <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-600"></div>
                    <span className="text-xs">Verificando...</span>
                  </div>
                )}
              </div>

              {/* QR Code */}
              <div className="flex justify-center mb-4">
                <div className="bg-white p-4 rounded-lg border">
                  <QRCodeSVG value={pixData.qrCode} size={200} />
                </div>
              </div>

              {/* Código PIX */}
              <div className="space-y-2">
                <p className="text-sm text-gray-600">Ou copie o código PIX:</p>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-gray-100 p-2 rounded text-xs font-mono break-all">
                    {pixData.qrCodeText}
                  </div>
                  <Button
                    onClick={copyPixCode}
                    size="sm"
                    variant="outline"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conteúdo do cartão */}
      {paymentMethod === 'credit_card' && paymentData && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 text-green-600 mb-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">Pagamento gerado com sucesso!</span>
              </div>
              <p className="text-sm text-green-800">
                ID do pagamento: {paymentData.paymentId}
              </p>
            </div>

            <Button
              onClick={handleRedirectToPayment}
              disabled={redirecting}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {redirecting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Redirecionando...
                </>
              ) : (
                <>
                  <ExternalLink className="w-5 h-5 mr-2" />
                  Ir para o PagBank
                </>
              )}
            </Button>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <Clock className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-900">Importante:</p>
                  <p className="text-xs text-yellow-800">
                    Após finalizar o pagamento no PagBank, retorne a esta página. 
                    O status será atualizado automaticamente.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Botões de ação */}
      {!pixData && !paymentData && (
        <div className="space-y-3">
          <Button
            onClick={handleGenerate}
            disabled={loading}
            className={`w-full ${
              paymentMethod === 'pix' 
                ? 'bg-green-600 hover:bg-green-700' 
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Gerando pagamento...
              </>
            ) : (
              <>
                {paymentMethod === 'pix' ? (
                  <Smartphone className="w-5 h-5 mr-2" />
                ) : (
                  <CreditCard className="w-5 h-5 mr-2" />
                )}
                {paymentMethod === 'pix' ? 'Gerar PIX' : 'Pagar com Cartão'}
              </>
            )}
          </Button>

          {onBack && (
            <Button
              onClick={onBack}
              variant="outline"
              className="w-full"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          )}
        </div>
      )}

      {/* Informações de segurança */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start space-x-2">
            <Shield className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-gray-900">Pagamento seguro</p>
              <p className="text-xs text-gray-600">
                {selectedMethod === 'pix' 
                  ? 'PIX é um meio de pagamento instantâneo, seguro e disponível 24h por dia.'
                  : 'Processado pelo PagBank com certificado SSL e criptografia de ponta a ponta.'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PagBankPixPayment;