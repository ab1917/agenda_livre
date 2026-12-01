import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import confetti from 'canvas-confetti';
import { cn } from '@/lib/utils';

interface Plan {
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description: string;
  features: string[];
  excluded?: string[];
  isPopular?: boolean;
  color: 'green' | 'blue';
  buttonLabel: string;
  href: string;
}

const plans: Plan[] = [
  {
    name: 'Free',
    monthlyPrice: 0,
    yearlyPrice: 0,
    description: 'Ideal para começar',
    features: ['10 agendamentos/mês', '3 serviços', '10 pagamentos online/mês', 'Agenda online', 'WhatsApp - Confirmações', 'Link de agendamento'],
    excluded: ['WhatsApp - Lembretes', 'Relatórios avançados'],
    color: 'green',
    buttonLabel: 'Começar Grátis',
    href: '/login',
  },
  {
    name: 'Start',
    monthlyPrice: 2490,
    yearlyPrice: 24900,
    description: 'Para crescer e automatizar',
    features: ['100 agendamentos/mês', '10 serviços', '100 pagamentos/mês', 'Agenda online', 'WhatsApp - Confirmações', 'WhatsApp - Lembretes', 'Link personalizado', 'Relatórios básicos'],
    excluded: ['Relatórios avançados'],
    isPopular: true,
    color: 'green',
    buttonLabel: 'Assinar',
    href: '/plans',
  },
  {
    name: 'Pro',
    monthlyPrice: 7990,
    yearlyPrice: 79900,
    description: 'Automações inteligentes',
    features: ['400 agendamentos/mês', '100 serviços', '400 pagamentos/mês', 'Agenda online completa', 'WhatsApp - Confirmações', 'WhatsApp - Lembretes', 'WhatsApp - Reagendamentos', 'WhatsApp - FAQ Automático', 'Relatórios avançados + exportação', 'Suporte prioritário'],
    color: 'green',
    buttonLabel: 'Assinar',
    href: '/plans',
  },
  {
    name: 'Super Plus',
    monthlyPrice: 15990,
    yearlyPrice: 159900,
    description: 'Para empresas sem limites',
    features: ['Agendamentos ilimitados', 'Serviços ilimitados', 'Pagamentos ilimitados', 'Agenda online completa', 'WhatsApp - Confirmações', 'WhatsApp - Lembretes', 'WhatsApp - Remarketing', 'WhatsApp - Reagendamentos', 'WhatsApp - FAQ Automático', 'Relatórios avançados + exportação', 'Suporte premium e onboarding', 'API personalizada'],
    color: 'blue',
    buttonLabel: 'Assinar',
    href: '/plans',
  },
];

const planFeatures = [
  { name: 'Agendamentos/mês', free: '10', start: '100', pro: '400', superPlus: 'Ilimitado' },
  { name: 'Serviços', free: '3', start: '10', pro: '100', superPlus: 'Ilimitado' },
  { name: 'Pagamentos online/mês', free: '10', start: '100', pro: '400', superPlus: 'Ilimitado' },
  { name: 'Agenda online', free: true, start: true, pro: true, superPlus: true },
  { name: 'Link de agendamento', free: true, start: true, pro: true, superPlus: true },
  { name: 'WhatsApp - Confirmações', free: true, start: true, pro: true, superPlus: true },
  { name: 'WhatsApp - Lembretes', free: false, start: true, pro: true, superPlus: true },
  { name: 'WhatsApp - Reagendamentos', free: false, start: false, pro: true, superPlus: true },
  { name: 'WhatsApp - FAQ Automático', free: false, start: false, pro: true, superPlus: true },
  { name: 'Relatórios básicos', free: false, start: true, pro: true, superPlus: true },
  { name: 'Relatórios avançados', free: false, start: false, pro: true, superPlus: true },
  { name: 'Exportação de dados', free: false, start: false, pro: true, superPlus: true },
  { name: 'Suporte prioritário', free: false, start: false, pro: true, superPlus: true },
  { name: 'Onboarding personalizado', free: false, start: false, pro: false, superPlus: true },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const PricingSection: React.FC = () => {
  const navigate = useNavigate();
  const [isYearly, setIsYearly] = useState(false);
  const switchRef = useRef<HTMLButtonElement>(null);

  const handleToggle = (checked: boolean) => {
    setIsYearly(checked);
    if (checked && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      confetti({
        particleCount: 60,
        spread: 70,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
        colors: ['#22c55e', '#3b82f6', '#a855f7', '#f59e0b'],
        ticks: 200,
        gravity: 1.2,
        decay: 0.94,
        startVelocity: 28,
        shapes: ['circle'],
      });
    }
  };

  const formatPrice = (cents: number) =>
    (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <section id="pricing" className="py-20 lg:py-28 border-t border-slate-800 bg-[#0F172A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">
            Planos para todos os tamanhos de negócio
          </h2>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Escolha o plano ideal e comece a automatizar seus agendamentos hoje mesmo
          </p>

          {/* Toggle */}
          <div className="flex items-center justify-center gap-3 mt-8">
            <span className={cn('text-sm font-medium transition-colors', !isYearly ? 'text-white' : 'text-slate-500')}>
              Mensal
            </span>
            <Switch
              ref={switchRef as any}
              checked={isYearly}
              onCheckedChange={handleToggle}
              className="data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-slate-700"
            />
            <span className={cn('text-sm font-medium transition-colors', isYearly ? 'text-white' : 'text-slate-500')}>
              Anual <span className="text-green-400 font-semibold">(2 meses grátis)</span>
            </span>
          </div>
        </motion.div>

        {/* Cards */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {plans.map((plan, index) => {
            const price = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
            const isBlue = plan.color === 'blue';

            return (
              <motion.div
                key={plan.name}
                variants={itemVariants}
                whileHover={{ y: -6, transition: { duration: 0.25 } }}
                className={cn(
                  'relative rounded-2xl border flex flex-col overflow-hidden',
                  plan.isPopular
                    ? 'bg-gradient-to-b from-green-500/20 to-blue-600/10 border-green-500/50'
                    : isBlue
                    ? 'bg-slate-800/60 border-blue-500/30'
                    : 'bg-slate-800/60 border-slate-700/50',
                )}
              >
                {plan.isPopular && (
                  <div className="absolute top-0 right-0 bg-amber-400 text-slate-900 px-3 py-1 rounded-bl-xl text-xs font-semibold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-current" /> Mais Popular
                  </div>
                )}

                <div className="p-6 flex-1">
                  <h3 className={cn('text-xl font-bold mb-1', isBlue ? 'text-blue-400' : 'text-green-400')}>
                    {plan.name}
                  </h3>
                  <p className="text-slate-400 text-sm mb-5">{plan.description}</p>

                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-slate-400 text-sm">R$</span>
                    <span className="text-4xl font-bold text-white tabular-nums">
                      <NumberFlow
                        value={price / 100}
                        format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                        transformTiming={{ duration: 500, easing: 'ease-out' }}
                        willChange
                      />
                    </span>
                    <span className="text-slate-400 text-sm">{isYearly ? '/ano' : '/mês'}</span>
                  </div>

                  <ul className="space-y-2.5 mb-6">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-300">
                        <Check className={cn('w-4 h-4 mt-0.5 flex-shrink-0', isBlue ? 'text-blue-400' : 'text-green-400')} />
                        {f}
                      </li>
                    ))}
                    {plan.excluded?.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                        <X className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 pt-0">
                  <Button
                    className={cn(
                      'w-full font-semibold transition-all',
                      plan.isPopular
                        ? 'bg-green-500 hover:bg-green-600 text-white'
                        : isBlue
                        ? 'bg-blue-500 hover:bg-blue-600 text-white'
                        : 'bg-transparent border border-green-500/50 text-green-400 hover:bg-green-500/10',
                    )}
                    onClick={() => navigate(plan.href)}
                  >
                    {plan.buttonLabel}
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Tabela Comparativa */}
        <motion.div
          className="mt-20"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          <div className="text-center mb-10">
            <h3 className="text-2xl lg:text-3xl font-bold text-white mb-2">Tabela Comparativa</h3>
            <p className="text-slate-400">Compare todos os recursos disponíveis em cada plano</p>
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-900/50 border-b border-slate-700">
                    <th className="text-left py-4 px-6 font-semibold text-white">Funcionalidades</th>
                    <th className="text-center py-4 px-6 font-semibold text-green-400">Free</th>
                    <th className="text-center py-4 px-6 font-semibold text-white bg-green-500/10 relative">
                      <div className="absolute top-0 left-0 right-0 bg-amber-400 text-slate-900 text-xs font-medium py-0.5">Popular</div>
                      <div className="mt-3">Start</div>
                    </th>
                    <th className="text-center py-4 px-6 font-semibold text-green-400">Pro</th>
                    <th className="text-center py-4 px-6 font-semibold text-blue-400">Super Plus</th>
                  </tr>
                </thead>
                <tbody>
                  {planFeatures.map((feature, index) => (
                    <tr key={feature.name} className={cn('border-b border-slate-800', index % 2 === 0 ? 'bg-slate-900/20' : '')}>
                      <td className="py-3.5 px-6 text-sm font-medium text-slate-300">{feature.name}</td>
                      {(['free', 'start', 'pro', 'superPlus'] as const).map((key, ki) => (
                        <td key={key} className={cn('text-center py-3.5 px-6', key === 'start' && 'bg-green-500/5')}>
                          {typeof feature[key] === 'boolean'
                            ? feature[key]
                              ? <Check className={cn('h-4 w-4 mx-auto', key === 'superPlus' ? 'text-blue-400' : 'text-green-400')} />
                              : <X className="h-4 w-4 text-slate-600 mx-auto" />
                            : <span className={cn('text-sm font-medium', key === 'start' ? 'text-green-400' : key === 'superPlus' ? 'text-blue-400' : 'text-slate-300')}>{feature[key]}</span>
                          }
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div
          className="text-center mt-12"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          <p className="text-slate-400 mb-5">Todos os planos incluem suporte técnico e atualizações gratuitas</p>
          <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white" onClick={() => navigate('/plans')}>
            Ver todos os detalhes
          </Button>
        </motion.div>
      </div>
    </section>
  );
};

export default PricingSection;
