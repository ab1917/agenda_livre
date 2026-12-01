import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { 
  BookOpen, 
  Calendar, 
  Users, 
  MessageSquare, 
  CreditCard, 
  Settings, 
  PlayCircle,
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';

const TutorialsPage = () => {
  const modules = [
    {
      id: "getting-started",
      title: "Primeiros Passos",
      icon: <PlayCircle className="w-5 h-5" />,
      description: "Tudo que você precisa para começar a usar o Você Agenda",
      tutorials: [
        {
          id: "create-account",
          title: "Criando e ativando sua conta",
          duration: "2 min",
          level: "Iniciante",
          steps: [
            "Acesse a página de cadastro e preencha seus dados básicos (Nome, E-mail, Senha).",
            "Verifique seu e-mail para ativar a conta através do link enviado.",
            "Faça login na plataforma e complete o assistente de configuração inicial.",
            "Defina o nome do seu negócio e o link personalizado (ex: agendalivre.com.br/seu-negocio)."
          ]
        },
        {
          id: "profile-setup",
          title: "Configurando seu perfil profissional",
          duration: "3 min",
          level: "Iniciante",
          steps: [
            "No menu lateral, vá em 'Configurações' > 'Perfil'.",
            "Adicione uma foto de perfil profissional ou logo da sua empresa.",
            "Escreva uma breve descrição sobre seu negócio para seus clientes lerem.",
            "Adicione links para suas redes sociais (Instagram, Facebook)."
          ]
        },
        {
          id: "working-hours",
          title: "Definindo horários de atendimento",
          duration: "4 min",
          level: "Intermediário",
          steps: [
            "Acesse 'Configurações' > 'Horários'.",
            "Ative os dias da semana em que você atende.",
            "Para cada dia, defina o horário de início e fim (ex: 09:00 às 18:00).",
            "Adicione intervalos de almoço clicando no ícone de '+' (ex: 12:00 às 13:00)."
          ]
        }
      ]
    },
    {
      id: "schedule",
      title: "Agenda",
      icon: <Calendar className="w-5 h-5" />,
      description: "Gerencie seus agendamentos e horários",
      tutorials: [
        {
          id: "new-appointment",
          title: "Criando um novo agendamento manual",
          duration: "2 min",
          level: "Iniciante",
          steps: [
            "No Painel ou na Agenda, clique no botão 'Novo Agendamento'.",
            "Selecione o serviço desejado e o profissional (se houver mais de um).",
            "Escolha a data e o horário disponível.",
            "Busque um cliente existente ou cadastre um novo rapidamente.",
            "Clique em 'Confirmar Agendamento'. O cliente receberá um aviso no WhatsApp."
          ]
        },
        {
          id: "manage-appointment",
          title: "Editando, reagendando e cancelando",
          duration: "3 min",
          level: "Iniciante",
          steps: [
            "Clique sobre o agendamento desejado na sua agenda.",
            "Para reagendar: arraste o card para outro horário ou clique em 'Editar' para mudar a data.",
            "Para cancelar: clique em 'Cancelar', informe o motivo e confirme. O cliente será notificado.",
            "Para marcar como realizado: clique em 'Concluir' após o atendimento."
          ]
        },
        {
          id: "block-time",
          title: "Bloqueando horários (Folgas/Feriados)",
          duration: "1 min",
          level: "Intermediário",
          steps: [
            "Na agenda, clique em um espaço vazio ou no botão 'Bloquear Horário'.",
            "Defina o período (data/hora início e fim) que ficará indisponível.",
            "Adicione uma observação (ex: 'Médico', 'Feriado').",
            "Esse horário não aparecerá mais disponível para agendamento online."
          ]
        },
        {
          id: "share-booking-link",
          title: "Compartilhando seu link de agendamento",
          duration: "2 min",
          level: "Iniciante",
          steps: [
            "No menu lateral, clique no botão 'Compartilhar' ou acesse 'Configurações' > 'Link Público'.",
            "Copie seu link personalizado (ex: voceagenda.app/seu-negocio).",
            "Compartilhe o link nas suas redes sociais (Instagram, Facebook, WhatsApp Status).",
            "Cole o link na bio do Instagram ou em posts para que clientes agendem diretamente.",
            "Você também pode enviar o link direto para clientes via WhatsApp."
          ]
        },
        {
          id: "qr-code-sticker",
          title: "Gerando adesivo com QR Code do link público",
          duration: "3 min",
          level: "Iniciante",
          steps: [
            "Acesse 'Configurações' > 'Link Público' ou clique no botão 'Compartilhar' no menu.",
            "Clique em 'Gerar QR Code' para visualizar o código QR do seu link de agendamento.",
            "Clique em 'Baixar Adesivo' para fazer download de um adesivo pronto para impressão.",
            "O adesivo já vem formatado com seu QR Code, logo e informações do negócio.",
            "Imprima o adesivo em papel adesivo e cole em locais visíveis (balcão, vitrine, porta).",
            "Clientes podem escanear o QR Code com a câmera do celular e agendar na hora!"
          ]
        }
      ]
    },
    {
      id: "clients",
      title: "Clientes",
      icon: <Users className="w-5 h-5" />,
      description: "Gestão completa da sua base de clientes",
      tutorials: [
        {
          id: "client-register",
          title: "Cadastrando e gerenciando clientes",
          duration: "2 min",
          level: "Iniciante",
          steps: [
            "Acesse o menu 'Clientes'.",
            "Clique em 'Novo Cliente' e preencha Nome e WhatsApp (obrigatórios).",
            "Adicione informações extras como Data de Nascimento (para marketing) e E-mail.",
            "Você pode adicionar etiquetas (tags) para segmentar seus clientes (ex: 'VIP', 'Inativo')."
          ]
        },
        {
          id: "client-history",
          title: "Visualizando histórico e preferências",
          duration: "3 min",
          level: "Intermediário",
          steps: [
            "Clique no nome de um cliente na lista.",
            "Acesse a aba 'Histórico' para ver todos os agendamentos passados e futuros.",
            "Verifique o total gasto pelo cliente e a frequência de visitas.",
            "Adicione notas internas sobre preferências do cliente (ex: 'Prefere café sem açúcar')."
          ]
        }
      ]
    },
    {
      id: "whatsapp",
      title: "WhatsApp",
      icon: <MessageSquare className="w-5 h-5" />,
      description: "Automatize sua comunicação e reduza faltas",
      tutorials: [
        {
          id: "connect-whatsapp",
          title: "Conectando seu WhatsApp",
          duration: "3 min",
          level: "Iniciante",
          steps: [
            "Vá em 'Configurações' > 'WhatsApp'.",
            "Clique em 'Gerar QR Code'.",
            "Abra o WhatsApp no seu celular, vá em 'Aparelhos Conectados' e escaneie o código.",
            "Aguarde a confirmação de conexão. Agora o sistema enviará mensagens pelo seu número."
          ]
        },
        {
          id: "auto-messages",
          title: "Configurando mensagens automáticas",
          duration: "5 min",
          level: "Avançado",
          steps: [
            "Acesse a aba 'Automação' no menu WhatsApp.",
            "Ative as mensagens desejadas: Confirmação de Agendamento, Lembrete (24h antes), Lembrete (1h antes).",
            "Personalize o texto das mensagens usando variáveis como {nome_cliente}, {data}, {horario}.",
            "Configure mensagens de pós-venda para pedir avaliação ou retorno."
          ]
        }
      ]
    },
    {
      id: "payments",
      title: "Financeiro",
      icon: <CreditCard className="w-5 h-5" />,
      description: "Controle financeiro e pagamentos online",
      tutorials: [
        {
          id: "setup-mercadopago",
          title: "Configurando Mercado Pago",
          duration: "5 min",
          level: "Avançado",
          steps: [
            "Vá em 'Financeiro' > 'Configurações de Pagamento'.",
            "Clique em 'Mercado Pago' e depois em 'Conectar com Mercado Pago'.",
            "Você será redirecionado para o site do Mercado Pago. Faça login na sua conta.",
            "Autorize o Você Agenda a acessar sua conta (o dinheiro cai direto na sua conta MP).",
            "Após autorizar, você voltará automaticamente para o Você Agenda.",
            "Ative os métodos de pagamento desejados: PIX, Cartão de Crédito, Pagamento no local.",
            "Defina se deseja cobrar o valor total ou apenas um sinal (entrada) no agendamento.",
            "Ative 'Exigir pagamento para agendar' se desejar reduzir faltas a zero.",
            "Clique em 'Salvar' para finalizar a configuração."
          ]
        },
        {
          id: "setup-pagbank",
          title: "Configurando PagBank",
          duration: "5 min",
          level: "Avançado",
          steps: [
            "Crie uma conta no PagBank em: https://pagbank.vc/indica-conta-50f25790e (se ainda não tem).",
            "Acesse o painel do PagBank: https://minha.conta.pagbank.com.br",
            "Vá em Configurações → Integrações → Token.",
            "Clique em 'Gerar novo token' e dê um nome (ex: 'VocêAgenda').",
            "Copie o token gerado (guarde em local seguro).",
            "No Você Agenda, vá em 'Financeiro' > 'Configurações de Pagamento'.",
            "Clique em 'PagBank' e cole o token no campo 'Token PagBank'.",
            "Ative os métodos de pagamento desejados: PIX, Cartão de Crédito, Pagamento no local.",
            "Defina se deseja cobrar o valor total ou apenas um sinal (entrada) no agendamento.",
            "Ative 'Exigir pagamento para agendar' se desejar reduzir faltas a zero.",
            "Clique em 'Salvar' para finalizar a configuração."
          ]
        },
        {
          id: "payment-methods",
          title: "Entendendo os métodos de pagamento",
          duration: "3 min",
          level: "Iniciante",
          steps: [
            "PIX: Cliente paga na hora via QR Code. Você recebe imediatamente (taxa: 0,99% a 1,99%).",
            "Cartão de Crédito: Cliente paga com cartão. Você recebe em 14 a 30 dias (taxa: 3,99% a 4,99%).",
            "Pagamento no local: Cliente paga presencialmente (dinheiro, débito). Sem taxas online.",
            "Você pode ativar múltiplos métodos e deixar o cliente escolher na hora do agendamento.",
            "Recomendamos ativar PIX + Cartão + Local para dar mais opções aos clientes."
          ]
        },
        {
          id: "payment-settings",
          title: "Configurações avançadas de cobrança",
          duration: "4 min",
          level: "Avançado",
          steps: [
            "Valor Total: Cliente paga 100% do serviço no agendamento. Ideal para reduzir faltas.",
            "Sinal/Entrada: Cliente paga apenas uma porcentagem (ex: 50%) no agendamento. O restante paga presencialmente.",
            "Exigir pagamento: Se ativado, cliente só confirma agendamento após pagar. Faltas = zero.",
            "Não exigir pagamento: Cliente pode agendar sem pagar. Útil para clientes recorrentes/VIP.",
            "Você pode alterar essas configurações a qualquer momento sem afetar agendamentos já feitos."
          ]
        },
        {
          id: "financial-reports",
          title: "Relatórios e fluxo de caixa",
          duration: "4 min",
          level: "Intermediário",
          steps: [
            "Acesse o menu 'Financeiro' > 'Fluxo de Caixa'.",
            "Visualize suas receitas diárias, semanais e mensais.",
            "Registre despesas manuais (aluguel, luz, produtos) para ter o lucro líquido real.",
            "Exporte relatórios em PDF ou Excel para sua contabilidade.",
            "Acompanhe pagamentos pendentes, aprovados e cancelados em tempo real."
          ]
        }
      ]
    },
    {
      id: "settings",
      title: "Configurações",
      icon: <Settings className="w-5 h-5" />,
      description: "Ajustes gerais da plataforma e serviços",
      tutorials: [
        {
          id: "services",
          title: "Gerenciando serviços e preços",
          duration: "4 min",
          level: "Iniciante",
          steps: [
            "Vá em 'Configurações' > 'Serviços'.",
            "Clique em 'Novo Serviço'. Defina nome, preço e duração.",
            "Adicione uma imagem atraente para o serviço.",
            "Configure se o serviço permite agendamento online ou apenas interno."
          ]
        },
        {
          id: "team",
          title: "Adicionando membros da equipe",
          duration: "3 min",
          level: "Intermediário",
          steps: [
            "Acesse 'Configurações' > 'Equipe'.",
            "Adicione um novo membro com nome, e-mail e cor para a agenda.",
            "Defina quais serviços esse profissional realiza.",
            "Configure o horário de trabalho específico desse profissional, se for diferente do geral."
          ]
        }
      ]
    }
  ];

  return (
    <InstitutionalLayout 
      title="Tutoriais e Guias" 
      subtitle="Aprenda a dominar o Você Agenda com nossos guias passo a passo"
      heroIcon={<BookOpen className="w-12 h-12 text-blue-600" />}
    >
      <Tabs defaultValue="getting-started" className="w-full max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Sidebar Navigation */}
          <div className="md:col-span-3 lg:col-span-3">
            <div className="sticky top-24">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4 px-4">Módulos</h3>
              <TabsList className="flex flex-col h-auto w-full bg-transparent space-y-1 p-0">
                {modules.map((module) => (
                  <TabsTrigger 
                    key={module.id} 
                    value={module.id}
                    className="w-full justify-start px-4 py-3 text-sm font-medium text-gray-600 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:font-semibold rounded-lg transition-all"
                  >
                    <div className="flex items-center gap-3">
                      {module.icon}
                      <span>{module.title}</span>
                    </div>
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="mt-8 p-4 bg-gray-50 rounded-xl border border-gray-100">
                <h4 className="font-semibold text-gray-900 mb-2 text-sm">Precisa de ajuda?</h4>
                <p className="text-xs text-gray-500 mb-4">Nossa equipe está online para te ajudar.</p>
                <Button size="sm" variant="outline" className="w-full text-xs" onClick={() => window.location.href = 'mailto:suporte@agendalivre.com.br'}>
                  Falar com Suporte
                </Button>
              </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="md:col-span-9 lg:col-span-9">
            {modules.map((module) => (
              <TabsContent key={module.id} value={module.id} className="mt-0 animate-in fade-in-50 duration-300">
                <div className="mb-8">
                  <h2 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
                    {module.icon}
                    {module.title}
                  </h2>
                  <p className="text-lg text-gray-600">{module.description}</p>
                </div>

                <div className="grid gap-6">
                  {module.tutorials.map((tutorial) => (
                    <Card key={tutorial.id} className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-xl text-gray-900">{tutorial.title}</CardTitle>
                            <div className="flex items-center gap-3 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                {tutorial.duration} de leitura
                              </span>
                              <span>•</span>
                              <Badge variant="secondary" className="font-normal">
                                Nível {tutorial.level}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <Accordion type="single" collapsible className="w-full">
                          <AccordionItem value="steps" className="border-none">
                            <AccordionTrigger className="hover:no-underline py-2 bg-gray-50 px-4 rounded-lg text-gray-700 font-medium hover:bg-gray-100 transition-colors">
                              Ver passo a passo
                            </AccordionTrigger>
                            <AccordionContent className="pt-4 px-1">
                              <ol className="relative border-l border-gray-200 ml-3 space-y-6">
                                {tutorial.steps.map((step, index) => (
                                  <li key={index} className="mb-2 ml-6">
                                    <span className="absolute flex items-center justify-center w-6 h-6 bg-blue-100 rounded-full -left-3 ring-4 ring-white">
                                      <span className="text-xs font-bold text-blue-600">{index + 1}</span>
                                    </span>
                                    <p className="text-base font-normal text-gray-600 leading-relaxed">
                                      {step}
                                    </p>
                                  </li>
                                ))}
                              </ol>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="mt-12 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-blue-900 text-lg mb-1">Não encontrou o que procurava?</h3>
                    <p className="text-blue-700">Explore nossa Central de Ajuda completa ou entre em contato.</p>
                  </div>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
                    Acessar Central de Ajuda <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </TabsContent>
            ))}
          </div>
        </div>
      </Tabs>
    </InstitutionalLayout>
  );
};

export default TutorialsPage;
