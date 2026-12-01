import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Check, Crown, Star, Zap, Shield, ArrowLeft, Loader2 } from 'lucide-react';
import { STRIPE_CONFIG, PlanId, formatPrice } from '@/config/stripe';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAuth } from '@/contexts/AuthContext';

interface CustomCheckoutProps {
  selectedPlanId?: PlanId;
  onBack?: () => void;
}

const CustomCheckout: React.FC<CustomCheckoutProps> = ({ selectedPlanId, onBack }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { createCheckoutSession, isLoading, currentPlan } = useSubscription();
  
  // Estado para controlar faturamento anual
  const [yearlyBilling, setYearlyBilling] = useState(false);
  
  // Filtrar apenas planos pagos
  const paidPlans = Object.entries(STRIPE_CONFIG.plans)
    .filter(([id]) => id !== 'FREE')
    .map(([id, plan]) => ({
      id: id as PlanId,
      ...plan
    }));

  // Recebe o plano selecionado via state da navegação ou props
  const planFromState = location.state?.selectedPlanId;
  const yearlyFromState = location.state?.yearlyBilling;
  const defaultPlan = paidPlans.length > 0 ? paidPlans[0].id : 'START';
  
  // Garantir que o plano inicial seja válido
  const getValidPlan = (planId?: PlanId): PlanId => {
    if (planId && STRIPE_CONFIG.plans[planId] && planId !== 'FREE') {
      return planId;
    }
    return defaultPlan;
  };
  
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(
    getValidPlan((planFromState as PlanId) || (selectedPlanId as PlanId))
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  
  // Inicializar yearlyBilling com o estado recebido
  React.useEffect(() => {
    if (yearlyFromState !== undefined) {
      setYearlyBilling(yearlyFromState);
    }
  }, [yearlyFromState]);

  const selectedPlanDetails = STRIPE_CONFIG.plans[selectedPlan];
  
  // Função para obter o preço baseado no tipo de faturamento
  const getPlanPrice = (plan: any) => {
    return yearlyBilling ? plan.yearlyPrice : plan.price;
  };
  
  // Função para obter o Price ID correto do Stripe
  const getStripePriceId = (plan: any) => {
    return yearlyBilling ? plan.stripeYearlyPriceId : plan.stripePriceId;
  };
  
  // Verificação de segurança adicional
  if (!selectedPlanDetails) {
    console.error('Plano selecionado inválido:', selectedPlan);
    // Fallback para o primeiro plano pago disponível
    const fallbackPlan = (paidPlans[0]?.id as PlanId) || 'START';
    if (selectedPlan !== fallbackPlan) {
      setSelectedPlan(fallbackPlan);
    }
  }

  const handleCheckout = async () => {
    if (!user) {
      navigate('/login?redirect=/app/subscription');
      return;
    }

    const priceId = getStripePriceId(selectedPlanDetails);
    if (!priceId) {
      console.error('Price ID não configurado para o plano:', selectedPlan, 'yearly:', yearlyBilling);
      
      // Mostrar mensagem de erro específica
      if (yearlyBilling) {
        alert('Cobrança anual ainda não está disponível para este plano. Por favor, selecione a cobrança mensal.');
        setYearlyBilling(false);
      } else {
        alert('Este plano não está configurado para checkout. Entre em contato com o suporte.');
      }
      return;
    }

    setIsProcessing(true);
    setCheckoutError(null);
    
    try {
      await createCheckoutSession(selectedPlan as PlanId, yearlyBilling);
      // createCheckoutSession redireciona via window.location.href — não precisa de fallback
    } catch (error) {
      console.error('Erro ao criar sessão de checkout:', error);
      const message = error instanceof Error ? error.message : 'Falha ao iniciar o checkout. Verifique sua conexão e tente novamente.';
      setCheckoutError(message);
    } finally {
      setIsProcessing(false);
    }
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8">
      <div className="container max-w-6xl mx-auto px-4">
        {/* Header */}
        {/* Header com botão voltar */}
        {onBack && (
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={onBack}
              className="flex items-center gap-2 hover:bg-gray-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          </div>
        )}
        
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-white rounded-full p-3 shadow-lg">
              <Crown className="h-8 w-8 text-green-600" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Escolha seu plano ideal
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Desbloqueie todo o potencial do Você Agenda e faça seu negócio crescer
          </p>
          
          {/* Toggle anual/mensal */}
          <div className="flex items-center justify-center mt-6 space-x-3">
            <span className={`text-sm font-medium ${!yearlyBilling ? 'text-gray-900' : 'text-gray-500'}`}>
              Mensal
            </span>
            <button
              onClick={() => {
                // Verificar se algum plano tem Price ID anual configurado
                const hasYearlyPricing = paidPlans.some(plan => plan.stripeYearlyPriceId);
                if (hasYearlyPricing) {
                  setYearlyBilling(!yearlyBilling);
                }
              }}
              disabled={!paidPlans.some(plan => plan.stripeYearlyPriceId)}
              className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors focus:outline-none ${
                yearlyBilling ? 'bg-green-600' : 'bg-gray-300'
              } ${!paidPlans.some(plan => plan.stripeYearlyPriceId) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  yearlyBilling ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-sm font-medium ${yearlyBilling ? 'text-gray-900' : 'text-gray-500'} ${
              !paidPlans.some(plan => plan.stripeYearlyPriceId) ? 'opacity-50' : ''
            }`}>
              Anual
            </span>
            {!paidPlans.some(plan => plan.stripeYearlyPriceId) && (
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                Em breve
              </Badge>
            )}
            {yearlyBilling && paidPlans.some(plan => plan.stripeYearlyPriceId) && (
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Economize até 17%
              </Badge>
            )}
          </div>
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
                    onClick={() => setSelectedPlan(plan.id as PlanId)}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <Badge className="bg-gradient-to-r from-green-500 to-green-600 text-white px-3 py-1">
                          Mais Popular
                        </Badge>
                      </div>
                    )}
                    
                    <CardHeader className="text-center pb-4">
                      <div className={`mx-auto w-12 h-12 rounded-full bg-gradient-to-r ${getPlanColor(plan.id as PlanId)} flex items-center justify-center text-white mb-3`}>
                        {getPlanIcon(plan.id as PlanId)}
                      </div>
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      <div className="mt-2">
                        <span className="text-3xl font-bold">{formatPrice(getPlanPrice(plan))}</span>
                        <span className="text-gray-500 ml-1">/{yearlyBilling ? 'ano' : 'mês'}</span>
                        {yearlyBilling && (
                          <div className="text-sm text-gray-500 mt-1">
                            {formatPrice(plan.price)}/mês se pago anualmente
                          </div>
                        )}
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

          {/* Resumo do Checkout */}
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
                    {selectedPlanDetails ? (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Plano selecionado:</span>
                          <Badge variant="outline">{selectedPlanDetails.name}</Badge>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span>Tipo de cobrança:</span>
                          <span className="font-medium">{yearlyBilling ? 'Anual' : 'Mensal'}</span>
                        </div>
                        
                        <div className="flex items-center justify-between text-lg">
                          <span>Valor:</span>
                          <span className="font-bold">{formatPrice(getPlanPrice(selectedPlanDetails))}/${yearlyBilling ? 'ano' : 'mês'}</span>
                        </div>
                        
                        {yearlyBilling && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-500">Equivale a:</span>
                            <span className="text-gray-500">{formatPrice(selectedPlanDetails.yearlyPrice / 12)}/mês</span>
                          </div>
                        )}
                        
                        <div className="border-t pt-4">
                          <div className="flex items-center justify-between text-xl font-bold">
                            <span>Total:</span>
                            <span className="text-green-600">{formatPrice(getPlanPrice(selectedPlanDetails))}/${yearlyBilling ? 'ano' : 'mês'}</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-gray-500">Selecione um plano para continuar</p>
                      </div>
                    )}
                    
                    <Alert className="bg-green-50 border-green-200">
                      <Shield className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        Pagamento seguro processado pelo Stripe. Cancele a qualquer momento.
                      </AlertDescription>
                    </Alert>

                    {checkoutError && (
                      <Alert className="bg-red-50 border-red-200">
                        <AlertDescription className="text-red-800">
                          {checkoutError}
                          <div className="text-xs text-red-700 mt-2">
                            Dicas: desative bloqueadores/ETP para domínios Stripe, ou tente outro navegador.
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}
                    
                    <Button 
                      onClick={handleCheckout}
                      disabled={isProcessing || isLoading || !selectedPlanDetails}
                      className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-3 text-lg transition-all duration-200"
                    >
                      {isProcessing || isLoading ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          Processando...
                        </>
                      ) : selectedPlanDetails ? (
                        <>
                          <Crown className="h-5 w-5 mr-2" />
                          Assinar {selectedPlanDetails.name}
                        </>
                      ) : (
                        <>
                          <Crown className="h-5 w-5 mr-2" />
                          Selecione um plano
                        </>
                      )}
                    </Button>
                    
                    <div className="text-center">
                      <p className="text-sm text-gray-500">
                        Ao continuar, você concorda com nossos{' '}
                        <a href="#" className="text-green-600 hover:underline">
                          Termos de Serviço
                        </a>
                      </p>
                    </div>
                    
                    {yearlyBilling && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3 mt-4">
                        <p className="text-sm text-green-800 text-center">
                          💡 <strong>Economia garantida!</strong> Pagando anualmente você economiza até 17% comparado ao plano mensal.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              {/* Benefícios adicionais */}
              <Card className="mt-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                <CardContent className="p-4">
                  <h3 className="font-semibold text-blue-900 mb-3">Incluído em todos os planos:</h3>
                  <ul className="space-y-2 text-sm text-blue-800">
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Suporte técnico especializado
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Atualizações automáticas
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Backup automático dos dados
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Segurança de nível empresarial
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomCheckout;
