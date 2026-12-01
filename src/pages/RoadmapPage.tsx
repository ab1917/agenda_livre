import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { Map, CheckCircle2, Circle, Clock, Users, Calendar, Zap, CreditCard, Bell, BarChart2, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const StatusBadge = ({ status }: { status: 'done' | 'progress' | 'planned' }) => {
  if (status === 'done') return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 text-xs">Lançado</Badge>;
  if (status === 'progress') return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 text-xs">Em desenvolvimento</Badge>;
  return <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 text-xs">Planejado</Badge>;
};

const RoadmapCard = ({
  icon: Icon,
  title,
  description,
  quarter,
  status,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  quarter: string;
  status: 'done' | 'progress' | 'planned';
}) => {
  const borderColor = status === 'done' ? 'border-green-500' : status === 'progress' ? 'border-blue-500' : 'border-purple-400';
  const iconBg = status === 'done' ? 'bg-green-100 text-green-600' : status === 'progress' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600';

  return (
    <div className={`rounded-xl border border-gray-100 border-l-4 ${borderColor} bg-white shadow-sm p-5 flex gap-4`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${iconBg}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
          <h4 className="font-semibold text-gray-900 text-sm">{title}</h4>
          <span className="text-xs text-gray-400 whitespace-nowrap">{quarter}</span>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed mb-2">{description}</p>
        <StatusBadge status={status} />
      </div>
    </div>
  );
};

const RoadmapPage = () => {
  return (
    <InstitutionalLayout
      title="Roadmap de Produto"
      subtitle="Transparência total sobre o que já entregamos e o que vem por aí"
      heroIcon={<Map className="w-12 h-12 text-green-600" />}
    >
      {/* Legenda */}
      <div className="flex flex-wrap gap-4 mb-10 justify-center">
        {[
          { color: 'bg-green-500', label: 'Lançado' },
          { color: 'bg-blue-500', label: 'Em desenvolvimento' },
          { color: 'bg-purple-400', label: 'Planejado' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-2 text-sm text-gray-600">
            <span className={`w-3 h-3 rounded-full ${color}`} />
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Coluna: Concluído */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-green-200">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <h3 className="text-lg font-bold text-gray-900">Concluído</h3>
          </div>

          <RoadmapCard icon={Calendar} title="Agendamento Online" description="Página pública de agendamento com link único por profissional, seleção de serviço, data e horário." quarter="2025" status="done" />
          <RoadmapCard icon={Bell} title="Lembretes por WhatsApp" description="Envio automático de lembretes de agendamento via WhatsApp com integração Evolution API." quarter="2025" status="done" />
          <RoadmapCard icon={CreditCard} title="Pagamentos Online" description="Integração com Mercado Pago e PagBank para pagamento no ato do agendamento (cartão e PIX)." quarter="2025" status="done" />
          <RoadmapCard icon={BarChart2} title="Fluxo de Caixa" description="Relatórios financeiros com visão de receitas, despesas e saldo por período." quarter="2025" status="done" />
          <RoadmapCard icon={Zap} title="Imagens nos Serviços" description="Upload de imagens para cada serviço, exibidas na página pública de agendamento." quarter="Fev 2026" status="done" />
          <RoadmapCard icon={Users} title="Limites por Plano" description="Controle de agendamentos, serviços e clientes por plano com bloqueio automático ao atingir o limite." quarter="Fev 2026" status="done" />
        </div>

        {/* Coluna: Em Desenvolvimento */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-blue-200">
            <Clock className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-gray-900">Em Desenvolvimento</h3>
          </div>

          <RoadmapCard
            icon={Users}
            title="Múltiplos Profissionais"
            description="Suporte a equipes: planos Pro (até 10) e Super Plus (até 100 profissionais). Cada profissional tem sua própria agenda, disponibilidade e bloqueios. O cliente escolhe o profissional no booking público."
            quarter="Q2 2026"
            status="progress"
          />
          <RoadmapCard
            icon={Calendar}
            title="Booking Multi-Profissional"
            description="Página pública com seleção de profissional → serviços que ele realiza → disponibilidade individual. Contas Free/Start mantêm o fluxo atual sem mudanças."
            quarter="Q2 2026"
            status="progress"
          />
          <RoadmapCard
            icon={Smartphone}
            title="App Mobile (PWA Aprimorado)"
            description="Experiência mobile otimizada com instalação como app, notificações push e acesso offline ao calendário."
            quarter="Q2 2026"
            status="progress"
          />
        </div>

        {/* Coluna: Planejado */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-purple-200">
            <Circle className="w-5 h-5 text-purple-600" />
            <h3 className="text-lg font-bold text-gray-900">Planejado</h3>
          </div>

          <RoadmapCard
            icon={Users}
            title="Gestão de Equipe"
            description="Painel para cadastrar, editar e desativar profissionais da equipe. Cada profissional vinculado aos serviços que realiza. Visão consolidada de agenda e faturamento por profissional."
            quarter="Q3 2026"
            status="planned"
          />
          <RoadmapCard
            icon={Zap}
            title="Marketing Automatizado"
            description="Campanhas de WhatsApp e e-mail para reativação de clientes inativos, aniversários e promoções sazonais."
            quarter="Q3 2026"
            status="planned"
          />
          <RoadmapCard
            icon={CreditCard}
            title="Clube de Assinaturas"
            description="Planos de recorrência para clientes: pacotes mensais de serviços com cobrança automática."
            quarter="Q3 2026"
            status="planned"
          />
          <RoadmapCard
            icon={BarChart2}
            title="Relatórios Avançados"
            description="Dashboard com métricas por profissional, taxa de cancelamento, serviços mais vendidos e projeção de receita."
            quarter="Q4 2026"
            status="planned"
          />
        </div>

      </div>

      {/* Nota sobre múltiplos profissionais */}
      <div className="mt-12 rounded-xl bg-green-50 border border-green-200 p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h4 className="font-semibold text-green-900 mb-1">Múltiplos Profissionais — Como vai funcionar</h4>
            <p className="text-sm text-green-800 leading-relaxed">
              Os serviços ficam centralizados na conta e cada profissional é vinculado aos serviços que realiza.
              O cliente acessa um link único da conta, escolhe o profissional, vê apenas os serviços disponíveis para ele
              e agenda no horário livre da agenda individual. Contas Free e Start continuam com o fluxo atual sem nenhuma mudança.
              Disponível nos planos <strong>Pro</strong> (até 10 profissionais) e <strong>Super Plus</strong> (até 100 profissionais).
            </p>
          </div>
        </div>
      </div>
    </InstitutionalLayout>
  );
};

export default RoadmapPage;
