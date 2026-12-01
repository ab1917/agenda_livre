import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { Plug, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const IntegrationsPage = () => {
  const integrations = [
    {
      name: "WhatsApp Business",
      description: "Conecte seu número comercial para enviar confirmações e lembretes automáticos.",
      icon: "https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg",
      status: "Nativo"
    },
    {
      name: "Google Calendar",
      description: "Sincronize sua agenda do Google para evitar conflitos de horários.",
      icon: "https://upload.wikimedia.org/wikipedia/commons/a/a5/Google_Calendar_icon_%282020%29.svg",
      status: "Em Breve"
    },
    {
      name: "Stripe",
      description: "Receba pagamentos por cartão de crédito e débito com segurança.",
      icon: "https://upload.wikimedia.org/wikipedia/commons/b/ba/Stripe_Logo%2C_revised_2016.svg",
      status: "Nativo"
    },
    {
      name: "Mercado Pago",
      description: "Aceite PIX e cartões nacionais com facilidade.",
      icon: "https://logodownload.org/wp-content/uploads/2019/06/mercado-pago-logo.png",
      status: "Nativo"
    },
    {
      name: "PagBank",
      description: "Receba pagamentos via PIX, cartão e boleto com segurança.",
      icon: "https://logodownload.org/wp-content/uploads/2021/11/pagbank-logo.png",
      status: "Nativo"
    },
    {
      name: "Zoom",
      description: "Crie links de reunião automaticamente para serviços online.",
      icon: "https://upload.wikimedia.org/wikipedia/commons/2/25/Zoom_Logo_2022.jpg",
      status: "Em Breve"
    },
    {
      name: "Mailchimp",
      description: "Exporte seus contatos para campanhas de e-mail marketing.",
      icon: "https://upload.wikimedia.org/wikipedia/commons/c/c5/Mailchimp_freddie_icon.svg",
      status: "Em Breve"
    }
  ];

  return (
    <InstitutionalLayout 
      title="Integrações" 
      subtitle="Conecte o Você Agenda às ferramentas que você já usa"
      heroIcon={<Plug className="w-12 h-12 text-blue-600" />}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrations.map((integration, index) => (
          <Card key={index} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-gray-50 rounded-lg p-2 flex items-center justify-center">
                  <img src={integration.icon} alt={integration.name} className="w-full h-full object-contain" />
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  integration.status === 'Nativo' ? 'bg-green-100 text-green-700' :
                  integration.status === 'Beta' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {integration.status}
                </span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{integration.name}</h3>
              <p className="text-gray-600 text-sm mb-6 h-12">{integration.description}</p>
              <Button variant="outline" className="w-full" disabled={integration.status === 'Em Breve'}>
                {integration.status === 'Em Breve' ? 'Aguarde' : 'Ver Detalhes'}
                {integration.status !== 'Em Breve' && <ArrowRight className="w-4 h-4 ml-2" />}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </InstitutionalLayout>
  );
};

export default IntegrationsPage;