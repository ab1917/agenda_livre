import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Check, Star, X, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAuth } from '@/contexts/AuthContext';
import { ReferralService } from '@/services/ReferralService';
import { supabase } from '@/integrations/supabase/client';
import { STRIPE_CONFIG } from '@/config/stripe';

// Definição das funcionalidades dos planos
const planFeatures = {
  agendamentos: {
    free: '10/mês',
    start: '100/mês',
    pro: '400/mês',
    superplus: 'Ilimitados'
  },
  servicos: {
    free: '3',
    start: '10',
    pro: '100',
    superplus: 'Ilimitados'
  },
  pagamentos: {
    free: 'Não disponível',
    start: 'Disponível',
    pro: 'Disponível',
    superplus: 'Disponível'
  },
  whatsapp: {
    free: 'Básico',
    start: 'Automação completa',
    pro: 'Automação + FAQ',
    superplus: 'Automação + FAQ'
  },
  suporte: {
    free: 'Email',
    start: 'Email + Chat',
    pro: 'Prioritário',
    superplus: 'Premium 24/7'
  }
};

const PlansPage: React.FC = () => {
  const navigate = useNavigate();
  const { createCheckoutSession, currentPlan, isLoading } = useSubscription();
  const { user } = useAuth();
  const [yearlyBilling, setYearlyBilling] = useState(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralValid, setReferralValid] = useState(false);
  const [checkingReferral, setCheckingReferral] = useState(false);

  useEffect(() => {
    const saved = ReferralService.getSavedReferral();
    if (saved) {
      setCheckingReferral(true);
      ReferralService.validateCode(saved).then(({ valid }) => {
        setReferralValid(valid);
        if (valid) setReferralCode(saved);
        setCheckingReferral(false);
      });
    }
  }, []);

  const handleSubscribe = async (planId: string) => {
    if (!user) {
      navigate('/login?redirect=/plans');
      return;
    }

    if (planId === 'FREE') {
      navigate('/app');
      return;
    }

    // Se há referral válido e o plano é Start ou Pro, usar Edge Function com desconto
    if (referralValid && referralCode && (planId === 'START' || planId === 'PRO')) {
      try {
        const plan = STRIPE_CONFIG.plans[planId as keyof typeof STRIPE_CONFIG.plans];
        const priceId = yearlyBilling ? plan.stripeYearlyPriceId : plan.stripePriceId;

        if (!priceId) {
          navigate('/app/subscription', { state: { selectedPlanId: planId, yearlyBilling } });
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;

        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout-with-referral`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              priceId,
              userId: user.id,
              userEmail: user.email,
              referralCode,
              isYearly: yearlyBilling,
            }),
          }
        );

        const data = await res.json();
        if (data.url) {
          ReferralService.clearReferral();
          window.location.href = data.url;
          return;
        }
      } catch (err) {
        console.error('Erro ao criar checkout com referral:', err);
      }
    }

    navigate('/app/subscription', { state: { selectedPlanId: planId, yearlyBilling } });
  };

  // Animações para os elementos
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Banner de desconto por indicação */}
      {referralValid && referralCode && (
        <div className="bg-gradient-to-r from-green-500 to-blue-600 text-white text-center py-3 px-4">
          <Gift className="inline w-4 h-4 mr-2" />
          <strong>Você foi indicado!</strong> Ganhe {ReferralService.getDiscountPercent()}% de desconto na ativação dos planos Start ou Pro. O desconto será aplicado automaticamente no checkout.
        </div>
      )}
      {/* Header */}
      <motion.div 
        className="pt-24 pb-12 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
          Planos Você Agenda
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto px-4">
          Escolha o plano ideal para o seu negócio e comece a automatizar seus agendamentos hoje mesmo
        </p>
        
        {/* Toggle anual/mensal */}
        <div className="flex items-center justify-center mt-8 space-x-3">
          <span className={`text-sm font-medium ${!yearlyBilling ? 'text-gray-900' : 'text-gray-500'}`}>
            Mensal
          </span>
          <button
            onClick={() => setYearlyBilling(!yearlyBilling)}
            className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors focus:outline-none ${
              yearlyBilling ? 'bg-primary' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                yearlyBilling ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
          <span className={`text-sm font-medium ${yearlyBilling ? 'text-gray-900' : 'text-gray-500'}`}>
            Anual <span className="text-green-600 font-semibold">(2 meses grátis)</span>
          </span>
        </div>
      </motion.div>

      {/* Cards dos Planos com marcações visuais */}
      <motion.div 
        className="container px-4 mb-12 mx-auto"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Plano Free */}
          <motion.div 
            className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-green-500 text-gray-800 relative"
            variants={itemVariants}
          >
            <div className="absolute top-4 right-4">
              <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-semibold">
                Grátis
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-2xl font-bold mb-2 text-green-600">Free</h3>
              <p className="text-gray-600 mb-4">Ideal para começar</p>
              <div className="flex items-baseline mb-6">
                <span className="text-3xl font-bold text-gray-900">R$ 0,00</span>
                <span className="text-gray-500 ml-1">/mês</span>
              </div>
              
              {/* Marcações visuais dos recursos */}
              <div className="space-y-3 mb-8">
                <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                  <span className="text-sm font-medium">Agendamentos</span>
                  <span className="text-green-600 font-bold">10/mês</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">Serviços</span>
                  <span className="text-gray-600 font-bold">3</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">WhatsApp</span>
                  <span className="text-gray-600 text-xs">Básico</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">Relatórios</span>
                  <X className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>
            <div className="px-6 pb-6">
              <Button 
                className="w-full bg-green-500 text-white hover:bg-green-600 border border-green-500"
                onClick={() => handleSubscribe('FREE')}
                disabled={isLoading || currentPlan === 'FREE'}
              >
                {currentPlan === 'FREE' ? 'Plano Atual' : 'Começar Grátis'}
              </Button>
            </div>
          </motion.div>

          {/* Plano Start */}
          <motion.div 
            className="bg-gradient-to-r from-green-500 to-blue-600 rounded-xl shadow-lg overflow-hidden text-white relative transform scale-105"
            variants={itemVariants}
          >
            <div className="absolute top-0 right-0 bg-amber-400 text-blue-900 px-3 py-1 rounded-bl-lg font-medium text-sm">
              <Star className="h-4 w-4 inline mr-1" />
              Mais Popular
            </div>
            <div className="p-6">
              <h3 className="text-2xl font-bold mb-2">Start</h3>
              <p className="text-blue-100 mb-4">Para crescer e automatizar</p>
              <div className="flex items-baseline mb-6">
                <span className="text-3xl font-bold">
                  {yearlyBilling ? 'R$ 299,00' : 'R$ 24,90'}
                </span>
                <span className="text-blue-100 ml-1">
                  {yearlyBilling ? '/ano' : '/mês'}
                </span>
              </div>
              
              {/* Marcações visuais dos recursos */}
              <div className="space-y-3 mb-8">
                <div className="flex items-center justify-between p-2 bg-white bg-opacity-20 rounded">
                  <span className="text-sm font-medium">Agendamentos</span>
                  <span className="text-white font-bold">100/mês</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-white bg-opacity-10 rounded">
                  <span className="text-sm font-medium">Serviços</span>
                  <span className="text-white font-bold">10</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-white bg-opacity-10 rounded">
                  <span className="text-sm font-medium">WhatsApp</span>
                  <span className="text-white text-xs">Automação</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-white bg-opacity-10 rounded">
                  <span className="text-sm font-medium">Relatórios</span>
                  <Check className="h-4 w-4 text-white" />
                </div>
              </div>
            </div>
            <div className="p-6 pt-0">
              <Button 
                className="w-full bg-white text-blue-600 hover:bg-blue-50"
                onClick={() => handleSubscribe('START')}
                disabled={isLoading || currentPlan === 'START'}
              >
                {currentPlan === 'START' ? 'Plano Atual' : 'Assinar'}
              </Button>
            </div>
          </motion.div>

          {/* Plano Pro */}
          <motion.div 
            className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-green-600 text-gray-800 relative"
            variants={itemVariants}
          >
            <div className="absolute top-4 right-4">
              <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-semibold">
                Profissional
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-2xl font-bold mb-2 text-green-600">Pro</h3>
              <p className="text-gray-600 mb-4">Atendimento profissional</p>
              <div className="flex items-baseline mb-6">
                <span className="text-3xl font-bold text-gray-900">
                  {yearlyBilling ? 'R$ 799,00' : 'R$ 79,90'}
                </span>
                <span className="text-gray-500 ml-1">
                  {yearlyBilling ? '/ano' : '/mês'}
                </span>
              </div>
              
              {/* Marcações visuais dos recursos */}
              <div className="space-y-3 mb-8">
                <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                  <span className="text-sm font-medium">Agendamentos</span>
                  <span className="text-green-600 font-bold">400/mês</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">Serviços</span>
                  <span className="text-gray-600 font-bold">100</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">WhatsApp</span>
                  <span className="text-gray-600 text-xs">Completo</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">Relatórios</span>
                  <div className="flex items-center">
                    <Check className="h-4 w-4 text-green-600 mr-1" />
                    <span className="text-xs">Avançados</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 pt-0">
              <Button 
                className="w-full bg-green-600 text-white hover:bg-green-700"
                onClick={() => handleSubscribe('PRO')}
                disabled={isLoading || currentPlan === 'PRO'}
              >
                {currentPlan === 'PRO' ? 'Plano Atual' : 'Assinar'}
              </Button>
            </div>
          </motion.div>

          {/* Plano Super Plus */}
          <motion.div 
            className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-blue-600 text-gray-800 relative"
            variants={itemVariants}
          >
            <div className="absolute top-4 right-4">
              <div className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-semibold">
                Empresarial
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-2xl font-bold mb-2 text-blue-600">Super Plus</h3>
              <p className="text-gray-600 mb-4">Para empresas sem limites</p>
              <div className="flex items-baseline mb-6">
                <span className="text-3xl font-bold text-gray-900">
                  {yearlyBilling ? 'R$ 1599,00' : 'R$ 159,90'}
                </span>
                <span className="text-gray-500 ml-1">
                  {yearlyBilling ? '/ano' : '/mês'}
                </span>
              </div>
              
              {/* Marcações visuais dos recursos */}
              <div className="space-y-3 mb-8">
                <div className="flex items-center justify-between p-2 bg-blue-50 rounded">
                  <span className="text-sm font-medium">Agendamentos</span>
                  <span className="text-blue-600 font-bold">∞ Ilimitados</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">Serviços</span>
                  <span className="text-gray-600 font-bold">∞ Ilimitados</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">WhatsApp</span>
                  <span className="text-gray-600 text-xs">Completo</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">Suporte</span>
                  <div className="flex items-center">
                    <Star className="h-4 w-4 text-blue-600 mr-1" />
                    <span className="text-xs">Premium</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 pt-0">
              <Button 
                className="w-full bg-blue-600 text-white hover:bg-blue-700"
                onClick={() => handleSubscribe('SUPER_PLUS')}
                disabled={isLoading || currentPlan === 'SUPER_PLUS'}
              >
                {currentPlan === 'SUPER_PLUS' ? 'Plano Atual' : 'Assinar'}
              </Button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Tabela Comparativa */}
      <motion.div 
        className="container px-4 mb-12 mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.7 }}
      >
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-green-500 to-blue-600 text-white p-6">
            <h2 className="text-2xl font-bold text-center mb-2">Compare todos os planos</h2>
            <p className="text-center text-blue-100">Veja exatamente o que cada plano oferece</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-4 font-semibold text-gray-900">Recursos</th>
                  <th className="text-center p-4 font-semibold text-green-600">Free</th>
                  <th className="text-center p-4 font-semibold text-blue-600 bg-blue-50">Start</th>
                  <th className="text-center p-4 font-semibold text-green-600">Pro</th>
                  <th className="text-center p-4 font-semibold text-blue-600">Super Plus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                <tr>
                  <td className="p-4 font-medium text-gray-900">Agendamentos</td>
                  <td className="text-center p-4">{planFeatures.agendamentos.free}</td>
                  <td className="text-center p-4 bg-blue-50 font-semibold">{planFeatures.agendamentos.start}</td>
                  <td className="text-center p-4">{planFeatures.agendamentos.pro}</td>
                  <td className="text-center p-4 font-semibold text-blue-600">{planFeatures.agendamentos.superplus}</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-gray-900">Serviços</td>
                  <td className="text-center p-4">{planFeatures.servicos.free}</td>
                  <td className="text-center p-4 bg-blue-50 font-semibold">{planFeatures.servicos.start}</td>
                  <td className="text-center p-4">{planFeatures.servicos.pro}</td>
                  <td className="text-center p-4 font-semibold text-blue-600">{planFeatures.servicos.superplus}</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-gray-900">Pagamentos Online</td>
                  <td className="text-center p-4">{planFeatures.pagamentos.free}</td>
                  <td className="text-center p-4 bg-blue-50 font-semibold">{planFeatures.pagamentos.start}</td>
                  <td className="text-center p-4">{planFeatures.pagamentos.pro}</td>
                  <td className="text-center p-4 font-semibold text-blue-600">{planFeatures.pagamentos.superplus}</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-gray-900">Automação WhatsApp</td>
                  <td className="text-center p-4 text-sm">{planFeatures.whatsapp.free}</td>
                  <td className="text-center p-4 bg-blue-50 text-sm font-semibold">{planFeatures.whatsapp.start}</td>
                  <td className="text-center p-4 text-sm">{planFeatures.whatsapp.pro}</td>
                  <td className="text-center p-4 text-sm font-semibold text-blue-600">{planFeatures.whatsapp.superplus}</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-gray-900">Link de Agendamento</td>
                  <td className="text-center p-4">
                    <Check className="h-5 w-5 text-green-500 mx-auto" />
                  </td>
                  <td className="text-center p-4 bg-blue-50">
                    <div className="flex flex-col items-center">
                      <Check className="h-5 w-5 text-blue-600 mb-1" />
                      <span className="text-xs font-semibold">Personalizado</span>
                    </div>
                  </td>
                  <td className="text-center p-4">
                    <div className="flex flex-col items-center">
                      <Check className="h-5 w-5 text-green-600 mb-1" />
                      <span className="text-xs">Personalizado</span>
                    </div>
                  </td>
                  <td className="text-center p-4">
                    <div className="flex flex-col items-center">
                      <Check className="h-5 w-5 text-blue-600 mb-1" />
                      <span className="text-xs font-semibold">Personalizado</span>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-gray-900">Relatórios</td>
                  <td className="text-center p-4">
                    <X className="h-5 w-5 text-gray-400 mx-auto" />
                  </td>
                  <td className="text-center p-4 bg-blue-50">
                    <div className="flex flex-col items-center">
                      <Check className="h-5 w-5 text-blue-600 mb-1" />
                      <span className="text-xs font-semibold">Básicos</span>
                    </div>
                  </td>
                  <td className="text-center p-4">
                    <div className="flex flex-col items-center">
                      <Check className="h-5 w-5 text-green-600 mb-1" />
                      <span className="text-xs">Avançados + Export</span>
                    </div>
                  </td>
                  <td className="text-center p-4">
                    <div className="flex flex-col items-center">
                      <Check className="h-5 w-5 text-blue-600 mb-1" />
                      <span className="text-xs font-semibold">Avançados + Export</span>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-gray-900">Suporte</td>
                  <td className="text-center p-4 text-sm">{planFeatures.suporte.free}</td>
                  <td className="text-center p-4 bg-blue-50 text-sm font-semibold">{planFeatures.suporte.start}</td>
                  <td className="text-center p-4 text-sm">{planFeatures.suporte.pro}</td>
                  <td className="text-center p-4 text-sm font-semibold text-blue-600">{planFeatures.suporte.superplus}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>

      {/* FAQ ou CTA */}
      <motion.div 
        className="bg-white py-16"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.7 }}
      >
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">Ainda com dúvidas?</h2>
          <p className="text-lg text-gray-600 mb-8 max-w-3xl mx-auto">
            Entre em contato com nossa equipe de suporte para tirar todas as suas dúvidas
            e encontrar o plano perfeito para o seu negócio.
          </p>
          <Button 
            size="lg" 
            className="bg-primary hover:bg-primary/90"
            onClick={() => window.open('https://api.whatsapp.com/send?phone=5547999999999', '_blank')}
          >
            Falar com um consultor
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default PlansPage;
