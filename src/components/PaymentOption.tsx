
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  CreditCard, 
  Smartphone, 
  Clock, 
  CheckCircle, 
  QrCode, 
  Tag, 
  X,
  ShoppingCart 
} from 'lucide-react';
import { newPaymentService } from '@/services/newPaymentService';
import MercadoPagoCheckout from './MercadoPagoCheckout';
import { useCoupons } from '@/hooks/useCoupons';
import { toast } from '@/hooks/use-toast';

interface PaymentOptionProps {
  amount: number;
  description: string;
  clientName: string;
  clientEmail?: string;
  clientPhone: string;
  bookingId: string;
  professionalId: string;
  serviceId?: string;
  appointmentDate?: Date;
  appliedCoupon?: any;
  onPaymentGenerated: (paymentLink: string, paymentId: string) => void;
  onSkipPayment: () => void;
  onCouponApplied?: (coupon: any) => void;
}

const PaymentOption: React.FC<PaymentOptionProps> = ({
  amount,
  description,
  clientName,
  clientEmail,
  clientPhone,
  bookingId,
  professionalId,
  serviceId,
  appointmentDate,
  appliedCoupon: initialAppliedCoupon,
  onPaymentGenerated,
  onSkipPayment,
  onCouponApplied
}) => {
  const [isGeneratingPayment, setIsGeneratingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'pix' | 'credit_card'>('pix');
  const [selectedInstallments, setSelectedInstallments] = useState(1);
  const [showEmbeddedCheckout, setShowEmbeddedCheckout] = useState(false);
  const [checkoutType, setCheckoutType] = useState<'redirect' | 'embedded'>('redirect');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(initialAppliedCoupon);
  const [couponError, setCouponError] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  
  const { validateCouponFinal } = useCoupons();

  // Função para aplicar cupom
  const handleApplyCoupon = async () => {
    console.log('🔍 Validando cupom - Dados recebidos:');
    console.log('- couponCode:', couponCode.trim());
    console.log('- serviceId:', serviceId);
    console.log('- appointmentDate:', appointmentDate);
    
    if (!couponCode.trim() || !serviceId || !appointmentDate) {
      console.error('❌ Dados insuficientes para validar cupom:');
      console.error('- couponCode vazio:', !couponCode.trim());
      console.error('- serviceId ausente:', !serviceId);
      console.error('- appointmentDate ausente:', !appointmentDate);
      setCouponError('Dados insuficientes para validar o cupom');
      return;
    }

    setIsValidatingCoupon(true);
    setCouponError('');

    try {
      const paymentMethod = selectedPaymentMethod === 'pix' ? 'online' : 'online';
      const validation = await validateCouponFinal(
        couponCode.toUpperCase(),
        serviceId,
        appointmentDate,
        paymentMethod
      );

      if (validation.is_valid) {
        const couponData = {
          id: validation.coupon_id,
          discount_type: validation.discount_type,
          discount_value: validation.discount_value,
          max_discount: validation.max_discount,
          code: couponCode.toUpperCase()
        };
        
        setAppliedCoupon(couponData);
        setCouponError('');
        onCouponApplied?.(couponData);
        
        toast({
          title: 'Cupom aplicado!',
          description: `Desconto de ${validation.discount_type === 'percentage' ? validation.discount_value + '%' : 'R$ ' + validation.discount_value} aplicado com sucesso.`,
        });
      } else {
        setCouponError(validation.error_message || 'Cupom inválido para este método de pagamento');
        setAppliedCoupon(null);
      }
    } catch (error) {
      console.error('Erro ao validar cupom:', error);
      setCouponError('Erro ao validar cupom. Tente novamente.');
      setAppliedCoupon(null);
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  // Função para remover cupom
  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
    onCouponApplied?.(null);
  };

  // Calcular preço final com desconto
  const calculateFinalPrice = () => {
    if (!appliedCoupon) return amount;
    
    let discount = 0;
    if (appliedCoupon.discount_type === 'percentage') {
      discount = (amount * appliedCoupon.discount_value) / 100;
      if (appliedCoupon.max_discount && discount > appliedCoupon.max_discount) {
        discount = appliedCoupon.max_discount;
      }
    } else {
      discount = appliedCoupon.discount_value;
    }
    
    return Math.max(0, amount - discount);
  };

  const finalAmount = calculateFinalPrice();

  const handleGeneratePayment = async () => {
    if (checkoutType === 'embedded') {
      setShowEmbeddedCheckout(true);
      return;
    }

    setIsGeneratingPayment(true);
    setPaymentError(null);

    try {
      const paymentData = await newPaymentService.processPayment({
        professionalId,
        amount: finalAmount,
        description,
        clientName,
        clientEmail,
        clientPhone,
        paymentMethod: selectedPaymentMethod,
        installments: selectedInstallments,
        bookingId
      });

      if (paymentData.success && paymentData.paymentUrl && paymentData.paymentId) {
        onPaymentGenerated(paymentData.paymentUrl, paymentData.paymentId);
      } else {
        setPaymentError(paymentData.error || 'Erro ao gerar pagamento');
      }
    } catch (error) {
      setPaymentError('Erro inesperado ao gerar pagamento');
    } finally {
      setIsGeneratingPayment(false);
    }
  };

  const handleEmbeddedPaymentSuccess = (paymentData: any) => {
    console.log('Pagamento realizado com sucesso:', paymentData);
    onPaymentGenerated(paymentData.paymentLink, paymentData.paymentId);
    toast({
      title: "Pagamento realizado!",
      description: "Seu pagamento foi processado com sucesso.",
    });
  };

  const handleEmbeddedPaymentError = (error: string) => {
    console.error('Erro no pagamento embarcado:', error);
    setPaymentError(error);
    toast({
      title: "Erro no pagamento",
      description: error,
      variant: "destructive",
    });
  };

  const handleBackFromEmbedded = () => {
    setShowEmbeddedCheckout(false);
    setPaymentError(null);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const calculateInstallmentValue = (installments: number) => {
    return finalAmount / installments;
  };

  const generateInstallmentOptions = (maxInstallments: number = 12) => {
    const options = [];
    for (let i = 1; i <= Math.min(maxInstallments, 12); i++) {
      const installmentValue = calculateInstallmentValue(i);
      options.push({
        value: i,
        label: i === 1 
          ? `À vista - ${formatPrice(finalAmount)}`
          : `${i}x de ${formatPrice(installmentValue)} ${i > 3 ? 'com juros' : 'sem juros'}`
      });
    }
    return options;
  };

  if (showEmbeddedCheckout) {
    return (
      <MercadoPagoCheckout
        amount={finalAmount}
        description={description}
        clientName={clientName}
        clientEmail={clientEmail}
        clientPhone={clientPhone}
        bookingId={bookingId}
        professionalId={professionalId}
        paymentMethod={selectedPaymentMethod}
        installments={selectedPaymentMethod === 'credit_card' ? selectedInstallments : undefined}
        onPaymentSuccess={handleEmbeddedPaymentSuccess}
        onPaymentError={handleEmbeddedPaymentError}
        onBack={handleBackFromEmbedded}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Tipo de Checkout */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">Tipo de Checkout</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                checkoutType === 'redirect' 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setCheckoutType('redirect')}
            >
              <div className="flex items-center space-x-3">
                <QrCode className="h-6 w-6 text-blue-600" />
                <div>
                  <h4 className="font-medium">Redirecionamento</h4>
                  <p className="text-sm text-gray-600">Será redirecionado para a página do Mercado Pago</p>
                </div>
              </div>
            </div>
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                checkoutType === 'embedded' 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setCheckoutType('embedded')}
            >
              <div className="flex items-center space-x-3">
                <ShoppingCart className="h-6 w-6 text-blue-600" />
                <div>
                  <h4 className="font-medium">Checkout Integrado</h4>
                  <p className="text-sm text-gray-600">Pague sem sair desta página</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Forma de Pagamento
        </h3>
        <p className="text-gray-600 text-sm">
          Escolha como deseja pagar pelo seu agendamento
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pagamento Online */}
        <Card className="border-2 border-green-200 bg-green-50 hover:bg-green-100 transition-colors">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <CreditCard className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-800">Pagar Online</span>
              </div>
              <Badge className="bg-green-600 text-white">
                <CheckCircle className="w-3 h-3 mr-1" />
                Recomendado
              </Badge>
            </div>
            
            <div className="space-y-3 mb-4">
              {/* Método de Pagamento */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-green-700">Método:</label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={selectedPaymentMethod === 'pix' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedPaymentMethod('pix')}
                    className={selectedPaymentMethod === 'pix' ? 'bg-green-600 text-white' : ''}
                  >
                    <Smartphone className="w-4 h-4 mr-1" />
                    PIX
                  </Button>
                  <Button
                    type="button"
                    variant={selectedPaymentMethod === 'credit_card' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedPaymentMethod('credit_card')}
                    className={selectedPaymentMethod === 'credit_card' ? 'bg-green-600 text-white' : ''}
                  >
                    <CreditCard className="w-4 h-4 mr-1" />
                    Cartão
                  </Button>
                </div>
              </div>

              {/* Opções de Parcelamento (apenas para cartão) */}
              {selectedPaymentMethod === 'credit_card' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-green-700">Parcelamento:</label>
                  <Select value={selectedInstallments.toString()} onValueChange={(value) => setSelectedInstallments(parseInt(value))}>
                    <SelectTrigger className="w-full">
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
              )}

              <div className="space-y-1 text-sm text-green-700">
                <p>• Pagamento seguro</p>
                <p>• Confirmação instantânea</p>
                <p>• Agendamento garantido</p>
              </div>
            </div>

            {/* Seção de Cupom */}
            <div className="space-y-3 mb-4 border-t border-green-200 pt-3">
              <label className="text-sm font-medium text-green-700">Cupom de Desconto:</label>
              
              {!appliedCoupon ? (
                <div className="flex space-x-2">
                  <Input
                    type="text"
                    placeholder="Digite o código do cupom"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="flex-1 text-sm"
                    disabled={isValidatingCoupon}
                  />
                  <Button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={!couponCode.trim() || isValidatingCoupon}
                    size="sm"
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isValidatingCoupon ? (
                      <Clock className="w-4 h-4 animate-spin" />
                    ) : (
                      <Tag className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-green-100 p-2 rounded border border-green-200">
                  <div className="flex items-center space-x-2">
                    <Tag className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">
                      {appliedCoupon.code}
                    </span>
                    <span className="text-xs text-green-600">
                      ({appliedCoupon.discount_type === 'percentage' 
                        ? `${appliedCoupon.discount_value}%` 
                        : `R$ ${appliedCoupon.discount_value}`} desconto)
                    </span>
                  </div>
                  <Button
                    type="button"
                    onClick={handleRemoveCoupon}
                    size="sm"
                    variant="ghost"
                    className="text-green-600 hover:text-green-800 p-1"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
              
              {couponError && (
                <p className="text-red-600 text-xs">
                  {couponError}
                </p>
              )}
            </div>

            {/* Resumo de Preços */}
            {appliedCoupon && (
              <div className="space-y-1 mb-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Valor original:</span>
                  <span>{formatPrice(amount)}</span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span>Desconto:</span>
                  <span>-{formatPrice(amount - finalAmount)}</span>
                </div>
                <div className="border-t border-gray-200 pt-1 flex justify-between font-medium text-green-800">
                  <span>Total:</span>
                  <span>{formatPrice(finalAmount)}</span>
                </div>
              </div>
            )}

            <div className="text-center mb-4">
              <span className="text-2xl font-bold text-green-800">
                {selectedPaymentMethod === 'credit_card' && selectedInstallments > 1
                  ? `${selectedInstallments}x de ${formatPrice(calculateInstallmentValue(selectedInstallments))}`
                  : formatPrice(finalAmount)
                }
              </span>
              {selectedPaymentMethod === 'credit_card' && selectedInstallments > 1 && (
                <p className="text-sm text-green-600 mt-1">
                  Total: {formatPrice(finalAmount)}
                </p>
              )}
            </div>

            <Button 
              onClick={handleGeneratePayment}
              disabled={isGeneratingPayment}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {isGeneratingPayment ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Gerando pagamento...
                </>
              ) : (
                <>
                  {selectedPaymentMethod === 'pix' ? (
                    <QrCode className="w-4 h-4 mr-2" />
                  ) : (
                    <CreditCard className="w-4 h-4 mr-2" />
                  )}
                  {checkoutType === 'embedded' 
                    ? 'Pagar Agora' 
                    : selectedPaymentMethod === 'pix' ? 'Pagar com PIX' : 'Pagar com Cartão'
                  }
                </>
              )}
            </Button>

            {paymentError && (
              <p className="text-red-600 text-sm mt-2 text-center">
                {paymentError}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Pagamento no Local */}
        <Card className="border-2 border-gray-200 hover:bg-gray-50 transition-colors">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Clock className="w-5 h-5 text-gray-600" />
              <span className="font-medium text-gray-800">Pagar no Local</span>
            </div>
            
            <div className="space-y-2 mb-4">
              <p className="text-sm text-gray-600">
                • Pagamento na hora do atendimento
              </p>
              <p className="text-sm text-gray-600">
                • Dinheiro, cartão ou PIX
              </p>
              <p className="text-sm text-gray-600">
                • Confirmação por WhatsApp
              </p>
            </div>

            <div className="text-center mb-4">
              <span className="text-2xl font-bold text-gray-800">
                {formatPrice(finalAmount)}
              </span>
              {appliedCoupon && (
                <p className="text-sm text-gray-600 mt-1">
                  Valor original: {formatPrice(amount)}
                </p>
              )}
            </div>

            <Button 
              onClick={onSkipPayment}
              variant="outline"
              className="w-full border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Reservar Horário
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="text-center">
        <p className="text-xs text-gray-500">
          Pagamentos online são processados de forma segura através de nossos parceiros
        </p>
      </div>
    </div>
  );
};

export default PaymentOption;
