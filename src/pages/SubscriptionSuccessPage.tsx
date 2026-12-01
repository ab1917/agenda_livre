import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  ArrowRight, 
  Crown, 
  Star, 
  Zap, 
  Download, 
  Mail, 
  Calendar,
  Loader2
} from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAuth } from '@/contexts/AuthContext';
import { STRIPE_CONFIG, formatPrice } from '@/config/stripe';
import { supabase } from '@/integrations/supabase/singletonClient';

const SubscriptionSuccessPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { fetchSubscription } = useSubscription();
  const [isLoading, setIsLoading] = useState(true);
  const [activePlanCode, setActivePlanCode] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);

  const sessionId = searchParams.get('session_id');

  // Polling: aguarda o webhook processar e o plano ser atualizado no banco
  const pollForPlanUpdate = useCallback(async () => {
    if (!user) return false;

    const { data } = await supabase
      .from('subscriptions')
      .select('plans(code, name, price)')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const planCode = (data?.plans as any)?.code?.toUpperCase();
    if (planCode && planCode !== 'FREE') {
      setActivePlanCode(planCode);
      await fetchSubscription(); // atualiza o contexto global
      return true;
    }
    return false;
  }, [user, fetchSubscription]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let count = 0;
    const maxAttempts = 12; // 12 x 2.5s = 30s

    const tryPoll = async () => {
      const found = await pollForPlanUpdate();
      count++;
      setAttempts(count);

      if (!found && count < maxAttempts) {
        timer = setTimeout(tryPoll, 2500);
      } else {
        setIsLoading(false);
      }
    };

    tryPoll();
    return () => clearTimeout(timer);
  }, [pollForPlanUpdate]);

  const getPlanIcon = (planCode: string) => {
    switch (planCode) {
      case 'START': return <Zap className="h-6 w-6 text-blue-600" />;
      case 'PRO': return <Star className="h-6 w-6 text-purple-600" />;
      case 'SUPER_PLUS': return <Crown className="h-6 w-6 text-amber-600" />;
      default: return <CheckCircle className="h-6 w-6 text-green-600" />;
    }
  };

  const planDetails = activePlanCode
    ? STRIPE_CONFIG.plans[activePlanCode as keyof typeof STRIPE_CONFIG.plans]
    : null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-green-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">Confirmando sua assinatura...</h2>
          <p className="text-gray-500 mt-2">Aguarde enquanto ativamos seu plano</p>
          {attempts > 3 && (
            <p className="text-gray-400 text-sm mt-2">Isso pode levar alguns segundos...</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8">
      <div className="container max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <div className="bg-white rounded-full p-4 shadow-lg inline-block mb-6">
            <CheckCircle className="h-16 w-16 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">🎉 Pagamento Confirmado!</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Sua assinatura foi ativada com sucesso. Bem-vindo ao Você Agenda Premium!
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Detalhes da Assinatura */}
          <Card className="shadow-xl border-0">
            <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white rounded-t-lg">
              <CardTitle className="flex items-center">
                {activePlanCode && getPlanIcon(activePlanCode)}
                <span className="ml-3">Sua Nova Assinatura</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {planDetails ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Plano:</span>
                    <Badge className="bg-green-100 text-green-800">{planDetails.name}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Valor:</span>
                    <span className="text-lg font-bold text-green-600">
                      {formatPrice(planDetails.price)}/mês
                    </span>
                  </div>
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-3">Recursos inclusos:</h3>
                    <ul className="space-y-2">
                      {planDetails.features.map((feature, index) => (
                        <li key={index} className="flex items-start text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Assinatura Ativada!</h3>
                  <p className="text-gray-600">Sua assinatura premium foi ativada com sucesso.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Próximos Passos */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ArrowRight className="h-5 w-5 mr-2 text-blue-600" />
                  Próximos Passos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={() => navigate('/app')}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Ir para o Dashboard
                </Button>
                <Button variant="outline" onClick={() => navigate('/app/subscription')} className="w-full">
                  <Crown className="h-4 w-4 mr-2" />
                  Gerenciar Assinatura
                </Button>
                <Button variant="outline" onClick={() => window.open('/help', '_blank')} className="w-full">
                  <Download className="h-4 w-4 mr-2" />
                  Central de Ajuda
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
                  <Mail className="h-4 w-4 mr-2" />
                  📧 Confirmação por Email
                </h3>
                <div className="text-sm text-blue-800 space-y-2">
                  <p>• Enviamos um email de confirmação para <strong>{user?.email}</strong></p>
                  <p>• Você receberá a nota fiscal em até 24 horas</p>
                  <p>• Sua assinatura será renovada automaticamente</p>
                  <p>• Você pode cancelar a qualquer momento</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4">
                <h3 className="font-semibold text-green-900 mb-3">💬 Precisa de Ajuda?</h3>
                <p className="text-sm text-green-800 mb-2">
                  Nossa equipe está pronta para ajudar você a aproveitar ao máximo sua assinatura.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open('mailto:suporte@voceagenda.app', '_blank')}
                  className="border-green-300 text-green-700 hover:bg-green-100"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Entrar em Contato
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionSuccessPage;
