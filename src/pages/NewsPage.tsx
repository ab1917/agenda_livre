import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { Bell, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const NewsPage = () => {
  const news = [
    {
      version: "v2.5.0",
      date: "08 Fev, 2026",
      title: "Integração Nativa com Stripe",
      description: "Agora você pode receber pagamentos via cartão de crédito diretamente na plataforma com taxas reduzidas.",
      type: "Feature"
    },
    {
      version: "v2.4.2",
      date: "01 Fev, 2026",
      title: "Novo Dashboard Financeiro",
      description: "Reformulamos a visualização de receitas e despesas para dar mais clareza ao seu fluxo de caixa.",
      type: "Improvement"
    },
    {
      version: "v2.4.0",
      date: "15 Jan, 2026",
      title: "Agendamento Recorrente",
      description: "Clientes agora podem agendar serviços recorrentes (semanal, quinzenal, mensal) em uma única vez.",
      type: "Feature"
    }
  ];

  return (
    <InstitutionalLayout 
      title="Novidades e Atualizações" 
      subtitle="Fique por dentro das últimas melhorias do Você Agenda"
      heroIcon={<Bell className="w-12 h-12 text-blue-600" />}
    >
      <div className="max-w-3xl mx-auto">
        <div className="relative border-l-2 border-gray-200 pl-8 space-y-12">
          {news.map((item, index) => (
            <div key={index} className="relative">
              {/* Dot */}
              <div className="absolute -left-[41px] top-0 w-6 h-6 rounded-full bg-blue-100 border-4 border-white flex items-center justify-center">
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              </div>
              
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm font-mono text-gray-500">{item.date}</span>
                <Badge variant={item.type === 'Feature' ? 'default' : 'secondary'}>
                  {item.type === 'Feature' ? <Sparkles className="w-3 h-3 mr-1" /> : null}
                  {item.version}
                </Badge>
              </div>
              
              <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-gray-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </InstitutionalLayout>
  );
};

export default NewsPage;