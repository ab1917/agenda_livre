import React from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { STRIPE_CONFIG, PlanId, formatPrice } from '@/config/stripe';
import { useSubscription } from '@/contexts/SubscriptionContext';

interface PricingPlansProps {
  showFreePlan?: boolean;
}

export const PricingPlans: React.FC<PricingPlansProps> = ({ showFreePlan = true }) => {
  const { 
    createCheckoutSession, 
    isPlanActive, 
    isLoading, 
    subscription,
    cancelSubscription,
    resumeSubscription
  } = useSubscription();

  // Filtrar planos a serem exibidos
  const plans = Object.entries(STRIPE_CONFIG.plans)
    .filter(([id]) => showFreePlan || id !== 'FREE')
    .map(([id, plan]) => ({
      id: id as PlanId,
      ...plan
    }));

  // Manipular clique no botão de ação do plano
  const handlePlanAction = async (planId: PlanId) => {
    if (isPlanActive(planId)) {
      await cancelSubscription();
    } else if (subscription?.planId === planId && subscription?.cancelAtPeriodEnd) {
      await resumeSubscription();
    } else {
      await createCheckoutSession(planId);
    }
  };

  // Determinar o texto do botão com base no status da assinatura
  const getButtonText = (planId: PlanId) => {
    if (isPlanActive(planId)) {
      return 'Cancelar plano';
    } else if (subscription?.planId === planId && subscription?.cancelAtPeriodEnd) {
      return 'Retomar assinatura';
    } else if (planId === 'FREE') {
      return 'Plano atual';
    } else {
      return 'Assinar plano';
    }
  };

  // Determinar a variante do botão
  const getButtonVariant = (planId: PlanId): 'default' | 'outline' | 'destructive' => {
    if (isPlanActive(planId)) {
      return 'outline';
    } else if (subscription?.planId === planId && subscription?.cancelAtPeriodEnd) {
      return 'outline';
    } else if (planId === 'FREE') {
      return 'outline';
    } else {
      return 'default';
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {plans.map((plan) => (
        <Card 
          key={plan.id} 
          className={`flex flex-col ${isPlanActive(plan.id) ? 'border-primary' : ''}`}
        >
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              {plan.name}
              {isPlanActive(plan.id) && (
                <Badge variant="outline" className="ml-2">
                  Atual
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              {plan.id === 'FREE' ? (
                'Gratuito'
              ) : (
                <>
                  <span className="text-3xl font-bold">{formatPrice(plan.price)}</span>
                  <span className="ml-1 text-sm text-muted-foreground">/mês</span>
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-grow">
            <ul className="space-y-2">
              {plan.features.map((feature, index) => (
                <li key={index} className="flex items-start">
                  <Check className="mr-2 h-4 w-4 text-primary" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Button
              variant={getButtonVariant(plan.id)}
              className="w-full"
              onClick={() => handlePlanAction(plan.id)}
              disabled={
                isLoading || 
                (plan.id === 'FREE' && !subscription) || 
                (plan.id === 'FREE' && subscription?.planId === 'FREE')
              }
            >
              {getButtonText(plan.id)}
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
};

export default PricingPlans;
