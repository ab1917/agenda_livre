import React from 'react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ProtectedFeatureProps {
  feature: string;
  requiredPlan?: 'start' | 'pro' | 'super_plus';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

const PLAN_HIERARCHY = {
  FREE: 0,
  START: 1,
  PRO: 2,
  PRO_PLUS: 2,
  SUPER_PLUS: 3
};

const PLAN_NAMES = {
  FREE: 'FREE',
  START: 'START',
  PRO: 'PRO',
  PRO_PLUS: 'PRO',
  SUPER_PLUS: 'SUPER PLUS'
};

// Mapeamento de requiredPlan (minúsculo) para PlanId (maiúsculo)
const REQUIRED_PLAN_MAP: Record<string, string> = {
  start: 'START',
  pro: 'PRO',
  super_plus: 'SUPER_PLUS'
};

export const ProtectedFeature: React.FC<ProtectedFeatureProps> = ({
  feature,
  requiredPlan,
  children,
  fallback
}) => {
  const { currentPlan } = useSubscription();
  const navigate = useNavigate();
  
  const userPlanKey = (currentPlan || 'FREE').toUpperCase();
  const requiredPlanKey = requiredPlan ? REQUIRED_PLAN_MAP[requiredPlan] || requiredPlan.toUpperCase() : null;
  
  const hasAccess = !requiredPlanKey || 
    (PLAN_HIERARCHY[userPlanKey as keyof typeof PLAN_HIERARCHY] ?? 0) >= (PLAN_HIERARCHY[requiredPlanKey as keyof typeof PLAN_HIERARCHY] ?? 0);
  
  if (hasAccess) {
    return <>{children}</>;
  }
  
  if (fallback) {
    return <>{fallback}</>;
  }
  
  // Fallback padrão
  return (
    <div className="container mx-auto p-6">
      <Card className="max-w-2xl mx-auto mt-8 border-2 border-primary/20">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Lock className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">
            Recurso Disponível em Planos Superiores
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <p className="text-lg">
              O recurso <strong>{feature}</strong> está disponível apenas para planos{' '}
              <strong className="text-primary">{requiredPlan ? PLAN_NAMES[REQUIRED_PLAN_MAP[requiredPlan] as keyof typeof PLAN_NAMES] || requiredPlan.toUpperCase() : ''}</strong> ou superior.
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Seu plano atual:</span>
              <strong className="text-base">{PLAN_NAMES[userPlanKey as keyof typeof PLAN_NAMES] || 'FREE'}</strong>
            </div>
          </div>
          
          <div className="bg-primary/5 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Benefícios do Upgrade:
            </h4>
            <ul className="text-sm space-y-1 ml-6 list-disc">
              {(!requiredPlan || requiredPlan === 'start') && (
                <>
                  <li>Até 100 agendamentos por mês</li>
                  <li>Até 10 serviços</li>
                  <li>Relatórios básicos</li>
                  <li>WhatsApp - Confirmações e lembretes</li>
                </>
              )}
              {requiredPlan === 'pro' && (
                <>
                  <li>Até 400 agendamentos por mês</li>
                  <li>Até 100 serviços</li>
                  <li>Relatórios avançados + exportação</li>
                  <li>WhatsApp - Automação completa</li>
                </>
              )}
              {requiredPlan === 'super_plus' && (
                <>
                  <li>Agendamentos ilimitados</li>
                  <li>Serviços ilimitados</li>
                  <li>Relatórios customizados</li>
                  <li>Suporte premium 24/7</li>
                </>
              )}
            </ul>
          </div>
          
          <div className="flex gap-3">
            <Button 
              onClick={() => navigate('/app/subscription')}
              className="flex-1"
              size="lg"
            >
              Fazer Upgrade Agora
            </Button>
            <Button 
              onClick={() => navigate(-1)}
              variant="outline"
              size="lg"
            >
              Voltar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProtectedFeature;
