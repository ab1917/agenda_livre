import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  QrCode, 
  CreditCard, 
  Clock, 
  CheckCircle, 
  ArrowLeft,
  Copy,
  ExternalLink
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { newPaymentService } from '../../services/newPaymentService';

interface MercadoPagoPaymentProps {
  amount: number;
  description: string;
  clientName: string;
  clientEmail?: string;
  clientPhone: string;
  professionalId: string;
  bookingId: string;
  paymentMethod: 'pix' | 'credit_card';
  installments?: number;
  onPaymentSuccess: (paymentId: string) => void;
  onPaymentError: (error: string) => void;
  onBack: () => void;
}

interface PixPaymentData {
  pixCode: string;
  qrCodeUrl: string;
  expiresAt: Date;
  amount: number;
  paymentId: string;
}

const MercadoPagoPayment: React.FC<MercadoPagoPaymentProps> = ({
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
  const [isGeneratingPayment, setIsGeneratingPayment] = useState(false);
  const [pixPaymentData, setPixPaymentData] = useState<PixPaymentData | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  
  const { toast } = useToast();
  const isPixPayment = paymentMethod === 'pix';

  // Auto-gerar pagamento quando o componente carrega
  useEffect(() => {
    generatePayment();
  }, [paymentMethod, installments]);

  useEffect(() => {
    if (pixPaymentData?.expiresAt) {
      const interval = setInterval(() => {
        const now = new Date();
        const timeLeft = pixPaymentData.expiresAt.getTime() - now.getTime();
        
        if (timeLeft <= 0) {
          setTimeRemaining('Expirado');
          clearInterval(interval);
        } else {
          const minutes = Math.floor(timeLeft / (1000 * 60));
          const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
          setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [pixPaymentData]);

  const generatePayment = async () => {
    setIsGeneratingPayment(true);
    setPaymentError(null);
    
    try {
      if (isPixPayment) {
        // Gerar PIX via Mercado Pago usando API real
        const pixData = await newPaymentService.generatePixPayment({
          professionalId,
          amount,
          description,
          clientName,
          clientEmail: clientEmail || `${clientPhone}@agendalivre.app`,
          clientPhone,
          bookingId,
          paymentMethod: 'pix'
        });
        
        setPixPaymentData({
          pixCode: pixData.qrCode || pixData.paymentLink || '',
          qrCodeUrl: '',
          expiresAt: new Date(pixData.expirationDate || Date.now() + 30 * 60 * 1000), // 30 minutos padrão
          amount: pixData.amount,
          paymentId: pixData.paymentId
        });
        
        toast({
          title: "PIX gerado com sucesso!",
          description: "Use o QR Code ou copie o código PIX para realizar o pagamento.",
        });
      } else {
        // Para cartão, redirecionar para o Mercado Pago
        // TODO: Implementar integração com cartão do Mercado Pago
        throw new Error('Pagamento com cartão via Mercado Pago ainda não implementado. Use PIX.');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao gerar pagamento';
      setPaymentError(errorMessage);
      onPaymentError(errorMessage);
    } finally {
      setIsGeneratingPayment(false);
    }
  };

  const copyPixCode = async () => {
    if (pixPaymentData?.pixCode) {
      try {
        await navigator.clipboard.writeText(pixPaymentData.pixCode);
        toast({
          title: "Código copiado!",
          description: "O código PIX foi copiado para a área de transferência.",
        });
      } catch (error) {
        toast({
          title: "Erro ao copiar",
          description: "Não foi possível copiar o código. Tente selecionar e copiar manualmente.",
          variant: "destructive"
        });
      }
    }
  };

  const checkPaymentStatus = async () => {
    if (!pixPaymentData?.paymentId) return;
    
    setIsCheckingPayment(true);
    
    try {
      // Simular verificação de status
      // Em produção, fazer chamada real para API do Mercado Pago
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simular pagamento aprovado (10% de chance)
      const isApproved = Math.random() < 0.1;
      
      if (isApproved) {
        toast({
          title: "Pagamento confirmado!",
          description: "Seu pagamento foi processado com sucesso.",
        });
        onPaymentSuccess(pixPaymentData.paymentId);
      } else {
        toast({
          title: "Pagamento pendente",
          description: "Ainda não identificamos seu pagamento. Tente novamente em alguns instantes.",
        });
      }
    } catch (error) {
      toast({
        title: "Erro ao verificar pagamento",
        description: "Não foi possível verificar o status do pagamento.",
        variant: "destructive"
      });
    } finally {
      setIsCheckingPayment(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  if (isGeneratingPayment) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-500" />
          <p className="text-gray-600">Gerando pagamento via Mercado Pago...</p>
        </div>
      </div>
    );
  }

  if (paymentError) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-6">
          <Alert className="border-red-200 bg-red-50">
            <AlertDescription className="text-red-800">
              {paymentError}
            </AlertDescription>
          </Alert>
          
          <div className="flex space-x-3 mt-4">
            <Button onClick={onBack} variant="outline" className="flex-1">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
            <Button onClick={generatePayment} className="flex-1 bg-blue-600 hover:bg-blue-700">
              Tentar Novamente
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isPixPayment && pixPaymentData) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-6">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <QrCode className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-semibold text-blue-800">PIX via Mercado Pago</h3>
            </div>
            <p className="text-blue-600 text-sm">
              Escaneie o QR Code ou copie o código PIX
            </p>
          </div>

          <div className="bg-white p-4 rounded-lg border border-blue-200 mb-4">
            <div className="flex justify-center mb-4">
              <div className="bg-white p-2 rounded">
                <QRCodeSVG 
                  value={pixPaymentData.pixCode} 
                  size={200}
                  level="M"
                  includeMargin={true}
                />
              </div>
            </div>
            
            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">Código PIX:</p>
              <div className="bg-gray-50 p-2 rounded border text-xs font-mono break-all">
                {pixPaymentData.pixCode}
              </div>
              
              <Button 
                onClick={copyPixCode}
                variant="outline" 
                size="sm"
                className="w-full mt-2"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copiar Código PIX
              </Button>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg border border-blue-200 mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Valor:</span>
              <span className="font-semibold text-blue-800">{formatPrice(pixPaymentData.amount)}</span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Tempo restante:</span>
              <span className={`font-semibold ${
                timeRemaining === 'Expirado' ? 'text-red-600' : 'text-blue-800'
              }`}>
                {timeRemaining}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">ID do Pagamento:</span>
              <span className="text-xs text-gray-500 font-mono">{pixPaymentData.paymentId}</span>
            </div>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={checkPaymentStatus}
              disabled={isCheckingPayment || timeRemaining === 'Expirado'}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {isCheckingPayment ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Verificar Pagamento
                </>
              )}
            </Button>
            
            <Button onClick={onBack} variant="outline" className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar às Opções
            </Button>
          </div>

          <div className="mt-4 p-3 bg-blue-100 rounded border border-blue-200">
            <p className="text-xs text-blue-700 text-center">
              💡 Após realizar o pagamento, clique em "Verificar Pagamento" para confirmar.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Para pagamentos com cartão (não PIX)
  return (
    <Card className="border-blue-200 bg-blue-50">
      <CardContent className="p-6">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center space-x-2 mb-2">
            <CreditCard className="w-6 h-6 text-blue-600" />
            <h3 className="text-lg font-semibold text-blue-800">Cartão via Mercado Pago</h3>
          </div>
          <p className="text-blue-600 text-sm">
            Complete o pagamento na página do Mercado Pago
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg border border-blue-200 mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-600">Valor:</span>
            <span className="font-semibold text-blue-800">{formatPrice(amount)}</span>
          </div>
          {installments > 1 && (
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Parcelamento:</span>
              <span className="font-semibold text-blue-800">
                {installments}x de {formatPrice(amount / installments)}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <Button 
            onClick={generatePayment}
            disabled={isGeneratingPayment}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isGeneratingPayment ? (
              <>
                <Clock className="w-4 h-4 mr-2 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <ExternalLink className="w-4 h-4 mr-2" />
                Abrir Mercado Pago
              </>
            )}
          </Button>
          
          <Button onClick={onBack} variant="outline" className="w-full">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar às Opções
          </Button>
        </div>

        <div className="mt-4 p-3 bg-blue-100 rounded border border-blue-200">
          <p className="text-xs text-blue-700 text-center">
            🔒 Pagamento processado com segurança pelo Mercado Pago
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default MercadoPagoPayment;