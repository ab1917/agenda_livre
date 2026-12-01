import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Check, Crown, Star, Zap, Shield, ArrowLeft, Loader2, CreditCard } from 'lucide-react';
import { STRIPE_CONFIG, PlanId, formatPrice } from '@/config/stripe';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

// Carrega o Stripe
const stripePromise = loadStripe(STRIPE_CONFIG.publishableKey);

interface CheckoutFormProps {
  selectedPlan: PlanId;
  onBack?: () => void;
}

const CheckoutForm: React.FC<CheckoutFormProps> = ({ selectedPlan, onBack }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const selectedPlanDetails = STRIPE_CONFIG.plans[selectedPlan];

  // Criar Payment Intent quando o componente carrega
  useEffect(() => {
    if (!user || !selectedPlanDetails) return;

    const createPaymentIntent = async () => {
      try {
        const response = await fetch('/api/stripe/create-payment-intent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            planId: selectedPlan,
            amount: Math.round(selectedPlanDetails.price * 100), // Converter para centavos
            currency: 'brl',
            payment_method_types: ['card', 'pix'], // Incluir PIX
          }),
        });

        const data = await response.json();
        if (data.clientSecret) {
          setClientSecret(data.clientSecret);
        } else {
          setErrorMessage('Erro ao criar sessão de pagamento');
        }
      } catch (error) {
        console.error('Erro ao criar Payment Intent:', error);
        setErrorMessage('Erro ao inicializar pagamento');
      }
    };

    createPaymentIntent();
  }, [selectedPlan, selectedPlanDetails, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements || !clientSecret) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/app/subscription/success`,
        },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMessage(error.message || 'Erro no pagamento');
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Pagamento bem-sucedido
        navigate('/app/subscription/success');
      }
    } catch (error) {
      console.error('Erro no pagamento:', error);
      setErrorMessage('Erro inesperado no pagamento');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!clientSecret) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Carregando opções de pagamento...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Resumo do plano */}
      <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center text-green-800">
            <Crown className="h-5 w-5 mr-2" />
            Plano {selectedPlanDetails.name}
          </CardTitle>
          <CardDescription className="text-green-700">
            {formatPrice(selectedPlanDetails.price)}/mês
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {selectedPlanDetails.features.slice(0, 4).map((feature, index) => (
              <div key={index} className="flex items-center text-sm text-green-700">
                <Check className="h-4 w-4 mr-2 text-green-600" />
                {feature}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Formulário de pagamento */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CreditCard className="h-5 w-5 mr-2" />
            Método de Pagamento
          </CardTitle>
          <CardDescription>
            Escolha entre cartão de crédito ou PIX para finalizar sua assinatura
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Stripe Payment Element com suporte a PIX */}
            <div className="p-4 border rounded-lg bg-gray-50">
              <PaymentElement 
                options={{
                  layout: 'tabs',
                  paymentMethodOrder: ['card', 'pix'],
                  fields: {
                    billingDetails: {
                      name: 'auto',
                      email: 'auto',
                    },
                  },
                }}
              />
            </div>

            {errorMessage && (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <Alert className="bg-blue-50 border-blue-200">
              <Shield className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                <strong>Pagamento seguro:</strong> Seus dados são protegidos com criptografia de nível bancário.
                Para PIX, você receberá um QR Code para pagamento instantâneo.
              </AlertDescription>
            </Alert>

            <div className="flex gap-4">
              {onBack && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBack}
                  className="flex-1"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Button>
              )}
              
              <Button
                type="submit"
                disabled={!stripe || isProcessing}
                className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    <Crown className="h-4 w-4 mr-2" />
                    Finalizar Assinatura - {formatPrice(selectedPlanDetails.price)}
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Informações sobre PIX */}
      <Card className="bg-yellow-50 border-yellow-200">
        <CardContent className="p-4">
          <h3 className="font-semibold text-yellow-800 mb-2">💡 Sobre o pagamento PIX:</h3>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>• Pagamento instantâneo e seguro</li>
            <li>• Disponível 24/7, incluindo finais de semana</li>
            <li>• Você receberá um QR Code para escanear no seu banco</li>
            <li>• Confirmação imediata após o pagamento</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

interface StripeElementsCheckoutProps {
  selectedPlanId?: PlanId;
  onBack?: () => void;
}

const StripeElementsCheckout: React.FC<StripeElementsCheckoutProps> = ({ 
  selectedPlanId, 
  onBack 
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  // Filtrar apenas planos pagos
  const paidPlans = Object.entries(STRIPE_CONFIG.plans)
    .filter(([id]) => id !== 'FREE')
    .map(([id, plan]) => ({
      id: id as PlanId,
      ...plan
    }));

  // Recebe o plano selecionado via state da navegação ou props
  const planFromState = location.state?.selectedPlanId;
  const defaultPlan = paidPlans.length > 0 ? paidPlans[0].id : 'START';
  
  const getValidPlan = (planId?: PlanId): PlanId => {
    if (planId && STRIPE_CONFIG.plans[planId] && planId !== 'FREE') {
      return planId;
    }
    return defaultPlan;
  };
  
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(
    getValidPlan(planFromState || selectedPlanId)
  );
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const selectedPlanDetails = STRIPE_CONFIG.plans[selectedPlan];

  const getPlanIcon = (planId: PlanId) => {
    switch (planId) {
      case 'START':
        return <Zap className="h-5 w-5" />;
      case 'PRO':
        return <Star className="h-5 w-5" />;
      case 'SUPER_PLUS':
        return <Crown className="h-5 w-5" />;
      default:
        return <Check className="h-5 w-5" />;
    }
  };

  const getPlanColor = (planId: PlanId) => {
    switch (planId) {
      case 'START':
        return 'from-blue-500 to-blue-600';
      case 'PRO':
        return 'from-purple-500 to-purple-600';
      case 'SUPER_PLUS':
        return 'from-amber-500 to-amber-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const handleContinueToPayment = () => {
    if (!user) {
      navigate('/login?redirect=/app/subscription');
      return;
    }
    setShowPaymentForm(true);
  };

  if (showPaymentForm) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8">
        <div className="container max-w-4xl mx-auto px-4">
          <div className="text-center mb-8">
            <div className="bg-white rounded-full p-3 shadow-lg inline-block mb-4">
              <CreditCard className="h-8 w-8 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Finalizar Assinatura
            </h1>
            <p className="text-lg text-gray-600">
              Complete seu pagamento com cartão ou PIX
            </p>
          </div>

          <Elements 
            stripe={stripePromise} 
            options={{
              appearance: {
                theme: 'stripe',
                variables: {
                  colorPrimary: '#16a34a',
                  colorBackground: '#ffffff',
                  colorText: '#1f2937',
                  colorDanger: '#ef4444',
                  fontFamily: 'system-ui, sans-serif',
                  borderRadius: '8px',
                },
              },
              locale: 'pt-BR',
            }}
          >
            <CheckoutForm 
              selectedPlan={selectedPlan} 
              onBack={() => setShowPaymentForm(false)}
            />
          </Elements>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8">
      <div className="container max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            {onBack && (
              <Button
                variant="ghost"
                onClick={onBack}
                className="absolute left-4 top-8"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            )}
            <div className="bg-white rounded-full p-3 shadow-lg">
              <Crown className="h-8 w-8 text-green-600" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Escolha seu plano ideal
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Desbloqueie todo o potencial do Você Agenda com pagamento via cartão ou PIX
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Seleção de Planos */}
          <div className="lg:col-span-2">
            <div className="grid md:grid-cols-3 gap-6">
              {paidPlans.map((plan) => {
                const isSelected = selectedPlan === plan.id;
                const isPopular = plan.id === 'PRO';
                
                return (
                  <Card 
                    key={plan.id}
                    className={`relative cursor-pointer transition-all duration-300 hover:shadow-lg ${
                      isSelected 
                        ? 'ring-2 ring-green-500 shadow-lg transform scale-105' 
                        : 'hover:shadow-md'
                    }`}
                    onClick={() => setSelectedPlan(plan.id)}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <Badge className="bg-gradient-to-r from-green-500 to-green-600 text-white px-3 py-1">
                          Mais Popular
                        </Badge>
                      </div>
                    )}
                    
                    <CardHeader className="text-center pb-4">
                      <div className={`mx-auto w-12 h-12 rounded-full bg-gradient-to-r ${getPlanColor(plan.id)} flex items-center justify-center text-white mb-3`}>
                        {getPlanIcon(plan.id)}
                      </div>
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      <div className="mt-2">
                        <span className="text-3xl font-bold">{formatPrice(plan.price)}</span>
                        <span className="text-gray-500 ml-1">/mês</span>
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <ul className="space-y-2">
                        {plan.features.slice(0, 4).map((feature, index) => (
                          <li key={index} className="flex items-start text-sm">
                            <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                        {plan.features.length > 4 && (
                          <li className="text-sm text-gray-500 italic">
                            +{plan.features.length - 4} recursos adicionais
                          </li>
                        )}
                      </ul>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Resumo e Ação */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <Card className="shadow-xl border-0 bg-white">
                <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white rounded-t-lg">
                  <CardTitle className="flex items-center">
                    <Shield className="h-5 w-5 mr-2" />
                    Resumo do Pedido
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {selectedPlanDetails && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Plano selecionado:</span>
                          <Badge variant="outline">{selectedPlanDetails.name}</Badge>
                        </div>
                        
                        <div className="flex items-center justify-between text-lg">
                          <span>Valor mensal:</span>
                          <span className="font-bold">{formatPrice(selectedPlanDetails.price)}</span>
                        </div>
                        
                        <div className="border-t pt-4">
                          <div className="flex items-center justify-between text-xl font-bold">
                            <span>Total:</span>
                            <span className="text-green-600">{formatPrice(selectedPlanDetails.price)}/mês</span>
                          </div>
                        </div>
                      </>
                    )}
                    
                    <Alert className="bg-green-50 border-green-200">
                      <Shield className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        <strong>Métodos aceitos:</strong> Cartão de crédito e PIX. 
                        Pagamento seguro processado pelo Stripe.
                      </AlertDescription>
                    </Alert>
                    
                    <Button 
                      onClick={handleContinueToPayment}
                      disabled={!selectedPlanDetails}
                      className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-3 text-lg transition-all duration-200"
                    >
                      <CreditCard className="h-5 w-5 mr-2" />
                      Continuar para Pagamento
                    </Button>
                    
                    <div className="text-center">
                      <p className="text-sm text-gray-500">
                        Ao continuar, você concorda com nossos{' '}
                        <a href="#" className="text-green-600 hover:underline">
                          Termos de Serviço
                        </a>
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Métodos de pagamento aceitos */}
              <Card className="mt-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                <CardContent className="p-4">
                  <h3 className="font-semibold text-blue-900 mb-3">💳 Métodos de pagamento:</h3>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div className="flex items-center">
                      <CreditCard className="h-4 w-4 mr-2 text-blue-600" />
                      <span>Cartão de crédito (Visa, Mastercard, etc.)</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-4 h-4 mr-2 bg-blue-600 rounded flex items-center justify-center text-white text-xs font-bold">P</div>
                      <span>PIX - Pagamento instantâneo</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StripeElementsCheckout;