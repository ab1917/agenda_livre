
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, X, Crown, Zap } from 'lucide-react';
import { usePlanLimits } from '@/hooks/usePlanLimits';

interface PlanUpgradeProps {
  currentPlan: string;
  onUpgrade: (planName: string) => void;
  className?: string;
}

const PlanUpgrade = ({ currentPlan, onUpgrade, className }: PlanUpgradeProps) => {
  const { allPlans, isLoading } = usePlanLimits();

  if (isLoading) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="h-32 bg-gray-200 rounded-lg"></div>
      </div>
    );
  }

  const getPlanIcon = (planName: string) => {
    switch (planName) {
      case 'free':
        return <Zap className="w-5 h-5" />;
      case 'start':
        return <Zap className="w-5 h-5 text-green-600" />;
      case 'pro_plus':
        return <Crown className="w-5 h-5 text-yellow-600" />;
      default:
        return <Zap className="w-5 h-5" />;
    }
  };

  const getPlanDisplayName = (planName: string) => {
    switch (planName) {
      case 'free':
        return 'Grátis';
      case 'start':
        return 'Start';
      case 'pro_plus':
        return 'Pro Plus';
      default:
        return planName;
    }
  };

  return (
    <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 ${className}`}>
      {allPlans.map((plan) => (
        <Card 
          key={plan.plan_name} 
          className={`relative ${currentPlan === plan.plan_name ? 'ring-2 ring-green-500' : ''}`}
        >
          <CardHeader className="text-center">
            <div className="flex items-center justify-center mb-2">
              {getPlanIcon(plan.plan_name)}
              <CardTitle className="ml-2">{getPlanDisplayName(plan.plan_name)}</CardTitle>
            </div>
            {currentPlan === plan.plan_name && (
              <Badge className="absolute top-2 right-2 bg-green-500">Atual</Badge>
            )}
            <CardDescription>
              <span className="text-2xl font-bold text-gray-900">
                R$ {plan.price_monthly}
              </span>
              <span className="text-gray-600">/mês</span>
              {plan.price_yearly > 0 && (
                <div className="text-sm text-green-600">
                  ou R$ {plan.price_yearly}/ano (economize 2 meses)
                </div>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 mb-6">
              <div className="flex items-center">
                {plan.monthly_bookings_limit ? (
                  <Check className="w-4 h-4 text-green-500 mr-2" />
                ) : (
                  <X className="w-4 h-4 text-red-500 mr-2" />
                )}
                <span className="text-sm">
                  {plan.monthly_bookings_limit 
                    ? `${plan.monthly_bookings_limit} agendamentos/mês` 
                    : 'Agendamentos ilimitados'
                  }
                </span>
              </div>
              
              <div className="flex items-center">
                {plan.has_whatsapp_automation ? (
                  <Check className="w-4 h-4 text-green-500 mr-2" />
                ) : (
                  <X className="w-4 h-4 text-red-500 mr-2" />
                )}
                <span className="text-sm">WhatsApp automático</span>
              </div>
              
              <div className="flex items-center">
                {plan.has_payment_integration ? (
                  <Check className="w-4 h-4 text-green-500 mr-2" />
                ) : (
                  <X className="w-4 h-4 text-red-500 mr-2" />
                )}
                <span className="text-sm">Pagamentos online</span>
              </div>
              
              <div className="flex items-center">
                {plan.has_reminders ? (
                  <Check className="w-4 h-4 text-green-500 mr-2" />
                ) : (
                  <X className="w-4 h-4 text-red-500 mr-2" />
                )}
                <span className="text-sm">Lembretes automáticos</span>
              </div>
              
              <div className="flex items-center">
                {plan.has_advanced_reports ? (
                  <Check className="w-4 h-4 text-green-500 mr-2" />
                ) : (
                  <X className="w-4 h-4 text-red-500 mr-2" />
                )}
                <span className="text-sm">Relatórios avançados</span>
              </div>
            </div>
            
            <Button 
              onClick={() => onUpgrade(plan.plan_name)}
              variant={currentPlan === plan.plan_name ? "outline" : "default"}
              className="w-full"
              disabled={currentPlan === plan.plan_name}
            >
              {currentPlan === plan.plan_name ? 'Plano Atual' : 'Fazer Upgrade'}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default PlanUpgrade;
