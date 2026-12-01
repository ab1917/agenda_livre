import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MessageCircle, DollarSign, Check, Smartphone, CreditCard, Clock, Shield, X, Menu, Lock, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import {
  IconScissors, IconStethoscope, IconSparkles, IconSchool,
  IconTool, IconBarbell, IconCamera, IconBriefcase,
} from '@tabler/icons-react';
import InteractiveDemo from './InteractiveDemo';
import SharedFooter from '@/components/SharedFooter';
import TypewriterEffect from '@/components/TypewriterEffect';
import PricingSection from '@/components/landing/PricingSection';
import FaqSection from '@/components/landing/FaqSection';
import { ReferralService } from '@/services/ReferralService';

const LandingPage = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Captura código de indicação da URL e salva no localStorage
  useEffect(() => {
    ReferralService.saveReferralFromUrl();
  }, []);

  const typewriterTexts = [
    "confirmam no automático",
    "vendem 24 horas por dia",
    "trazem mais clientes",
    "fazem seu negócio crescer",
  ];

  const features = [
    { icon: <Calendar className="w-6 h-6" />, color: 'text-green-400', bg: 'bg-green-400/10', title: "Agendamento Simplificado", description: "Interface intuitiva para seus clientes agendarem em poucos cliques, 24 horas por dia, 7 dias por semana." },
    { icon: <MessageCircle className="w-6 h-6" />, color: 'text-blue-400', bg: 'bg-blue-400/10', title: "Automação via WhatsApp", description: "Confirmações, lembretes e reagendamentos automáticos via WhatsApp, reduzindo faltas em até 80%." },
    { icon: <CreditCard className="w-6 h-6" />, color: 'text-purple-400', bg: 'bg-purple-400/10', title: "Pagamento Online", description: "Receba pagamentos antecipados com Mercado Pago e PagSeguro, garantindo sua receita mesmo em caso de faltas." },
    { icon: <DollarSign className="w-6 h-6" />, color: 'text-yellow-400', bg: 'bg-yellow-400/10', title: "Dashboard Completo", description: "Visualize métricas importantes, agendamentos e financeiro em um painel intuitivo e personalizável." },
    { icon: <Clock className="w-6 h-6" />, color: 'text-pink-400', bg: 'bg-pink-400/10', title: "Gestão de Disponibilidade", description: "Configure horários de atendimento, intervalos, folgas e feriados com facilidade e flexibilidade." },
    { icon: <Shield className="w-6 h-6" />, color: 'text-teal-400', bg: 'bg-teal-400/10', title: "Personalização Completa", description: "Adapte o sistema ao seu negócio com URL personalizada, serviços categorizados e configurações avançadas." },
  ];

  const testimonials = [
    { name: "Ana Silva", profession: "Cabeleireira", avatar: "A", text: "Desde que uso o Você Agenda, minhas faltas diminuíram 90%! O bot do WhatsApp é perfeito.", rating: 5 },
    { name: "Carlos Mendes", profession: "Barbeiro", avatar: "C", text: "Meus clientes adoram receber confirmações automáticas. Muito profissional!", rating: 5 },
    { name: "Juliana Costa", profession: "Esteticista", avatar: "J", text: "O sistema de pagamento antecipado mudou meu negócio. Recomendo!", rating: 5 },
  ];

  const MobileMenu = () => (
    <div className="flex flex-col space-y-4 p-4 bg-[#0F172A]">
      <a href="#features" className="text-slate-300 hover:text-white transition-colors text-lg py-2">Funcionalidades</a>
      <a href="#pricing" className="text-slate-300 hover:text-white transition-colors text-lg py-2">Preços</a>
      <a href="#testimonials" className="text-slate-300 hover:text-white transition-colors text-lg py-2">Depoimentos</a>
      <a href="#faq" className="text-slate-300 hover:text-white transition-colors text-lg py-2">FAQ</a>
      <div className="border-t border-slate-700 pt-4 space-y-3">
        <Button variant="outline" className="w-full border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800"
          onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}>Entrar</Button>
        <Button className="w-full bg-green-500 hover:bg-green-600 text-white"
          onClick={() => { navigate('/login', { state: { isSignUp: true } }); setMobileMenuOpen(false); }}>Começar grátis hoje</Button>
      </div>
    </div>
  );

  try {
    return (
      <div className="min-h-screen bg-[#0F172A] text-white">

        {/* Header */}
        <header className="bg-[#0F172A]/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-8 lg:h-10 w-auto" fetchpriority="high" loading="eager" />
              <div className="hidden md:flex items-center space-x-8">
                <a href="#features" className="text-slate-400 hover:text-white transition-colors text-sm">Funcionalidades</a>
                <a href="#pricing" className="text-slate-400 hover:text-white transition-colors text-sm">Preços</a>
                <a href="#testimonials" className="text-slate-400 hover:text-white transition-colors text-sm">Depoimentos</a>
                <a href="#faq" className="text-slate-400 hover:text-white transition-colors text-sm">FAQ</a>
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800 bg-transparent" onClick={() => navigate('/login')}>Entrar</Button>
                <Button className="bg-green-500 hover:bg-green-600 text-white" onClick={() => navigate('/login', { state: { isSignUp: true } })}>Começar grátis hoje</Button>
              </div>
              <div className="md:hidden">
                <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-slate-800">
                      <Menu className="w-6 h-6" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-[300px] bg-[#0F172A] border-slate-800 p-0">
                    <div className="p-4 border-b border-slate-800">
                      <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-8 w-auto" loading="eager" />
                    </div>
                    <MobileMenu />
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="relative py-20 lg:py-32 overflow-hidden">
          {/* Glow background */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-green-500/10 rounded-full blur-3xl" />
            <div className="absolute top-1/3 right-1/4 w-[400px] h-[300px] bg-blue-500/10 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-4 py-1.5 text-sm text-green-400 mb-8">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              Comece grátis — sem cartão de crédito
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight mb-6">
              <span className="text-white">Agendamentos que</span>
              <br />
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent min-h-[1.2em] block">
                <TypewriterEffect texts={typewriterTexts} speed={120} deleteSpeed={80} pauseTime={2500} />
              </span>
            </h1>
            <p className="text-lg lg:text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
              Confirmações automáticas, lembretes por WhatsApp, pagamentos integrados e gestão completa — tudo em um só lugar.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 text-base font-semibold rounded-xl"
                onClick={() => navigate('/login', { state: { isSignUp: true } })}>
                <Smartphone className="w-5 h-5 mr-2" /> Começar agora
              </Button>
              <Button size="lg" variant="outline" className="border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800 bg-transparent px-8 py-4 text-base rounded-xl"
                onClick={() => document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' })}>
                Ver demonstração
              </Button>
            </div>
            <p className="text-sm text-slate-500">+5.000 profissionais já automatizaram seus agendamentos</p>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl mx-auto mt-16 pt-12 border-t border-slate-800">
              {[
                { value: '98%', label: 'dos brasileiros usam WhatsApp' },
                { value: '80%', label: 'redução de faltas' },
                { value: '45%', label: 'aumento na receita' },
                { value: '24/7', label: 'atendimento automático' },
              ].map((s, i) => (
                <div key={i} className="text-center">
                  <div className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">{s.value}</div>
                  <div className="text-xs lg:text-sm text-slate-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dores e Soluções */}
        <section className="py-20 lg:py-28 border-t border-slate-800 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/4 w-[500px] h-[300px] bg-red-500/5 rounded-full blur-3xl" />
            <div className="absolute top-1/2 right-1/4 w-[500px] h-[300px] bg-green-500/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

            {/* Header */}
            <div className="flex flex-col items-center text-center mb-16">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
                <X className="w-7 h-7" />
              </div>
              <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">
                Chega de perder tempo com{' '}
                <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">agenda manual</span>
              </h2>
              <p className="text-lg text-slate-400 max-w-2xl">Reconhece algum desses problemas?</p>
            </div>

            {/* Features grid — problemas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-12">
              {[
                { icon: <Clock className="w-5 h-5" />, title: "Confirmações manuais", description: "Horas perdidas confirmando horários pelo WhatsApp, um por um, todo dia." },
                { icon: <Calendar className="w-5 h-5" />, title: "Clientes que somem", description: "Cliente esquece o horário, não aparece e você perde tempo e dinheiro." },
                { icon: <Shield className="w-5 h-5" />, title: "Agenda desorganizada", description: "Anotações no papel, planilhas e WhatsApp misturados — sem controle nenhum." },
                { icon: <DollarSign className="w-5 h-5" />, title: "Sem controle financeiro", description: "Sem histórico de receita, sem relatórios, sem visão do que entra e sai." },
              ].map((f, i) => (
                <div key={i} className="flex gap-5">
                  <div className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                    {f.icon}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white mb-1">{f.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{f.description}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA card — solução */}
            <div className="rounded-2xl border border-green-500/20 bg-gradient-to-br from-green-500/10 to-blue-500/5 p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 border border-green-500/20 text-green-400">
                  <Check className="w-6 h-6" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Com o Você Agenda, tudo isso some</h3>
              <p className="text-slate-400 mb-6 max-w-xl mx-auto text-sm leading-relaxed">
                Lembretes automáticos, confirmações via WhatsApp, agenda online 24/7 e painel completo — tudo em um só lugar, sem esforço.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                {[
                  "Lembretes automáticos — zero faltas",
                  "Confirmação em 1 clique",
                  "Agenda acessível 24/7",
                  "Painel com histórico e financeiro",
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-slate-300">
                    <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Funcionalidades */}
        <section id="features" className="py-20 lg:py-28 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">Transforme seu negócio com o Você Agenda</h2>
              <p className="text-lg text-slate-400 max-w-3xl mx-auto">Uma solução completa que automatiza seus agendamentos e impulsiona seus resultados</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((f, i) => (
                <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6 hover:border-slate-600 transition-all duration-300 hover:bg-slate-800/80 group">
                  <div className={`w-12 h-12 ${f.bg} rounded-xl flex items-center justify-center mb-4 ${f.color}`}>{f.icon}</div>
                  <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Para quem é */}
        <section className="py-20 lg:py-28 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">Para quem é o Você Agenda?</h2>
              <p className="text-lg text-slate-400 max-w-2xl mx-auto">Ideal para qualquer profissional que trabalha com horários marcados</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 relative z-10 max-w-7xl mx-auto">
            {[
              { icon: <IconScissors size={28} />, title: 'Salões e Barbearias', description: 'Gerencie cortes, colorações e tratamentos com agenda online e lembretes automáticos.' },
              { icon: <IconStethoscope size={28} />, title: 'Clínicas e Consultórios', description: 'Confirmações automáticas e histórico de pacientes em um só lugar.' },
              { icon: <IconSparkles size={28} />, title: 'Estúdios de Estética', description: 'Organize procedimentos, horários e pagamentos antecipados sem esforço.' },
              { icon: <IconSchool size={28} />, title: 'Escolas e Cursos', description: 'Agende aulas, workshops e avaliações com confirmação automática por WhatsApp.' },
              { icon: <IconTool size={28} />, title: 'Assistência Técnica', description: 'Controle ordens de serviço e horários de atendimento com facilidade.' },
              { icon: <IconBarbell size={28} />, title: 'Personal Trainers', description: 'Gerencie treinos, alunos e pagamentos recorrentes de forma automatizada.' },
              { icon: <IconCamera size={28} />, title: 'Fotógrafos', description: 'Agende ensaios, eventos e reuniões com clientes sem perder nenhum horário.' },
              { icon: <IconBriefcase size={28} />, title: 'Advogados e Contadores', description: 'Consultas e reuniões organizadas com lembretes profissionais automáticos.' },
            ].map((item, index) => (
              <div
                key={item.title}
                className={cn(
                  'flex flex-col lg:border-r py-10 relative group/feature border-slate-800',
                  (index === 0 || index === 4) && 'lg:border-l border-slate-800',
                  index < 4 && 'lg:border-b border-slate-800',
                )}
              >
                {index < 4 && (
                  <div className="opacity-0 group-hover/feature:opacity-100 transition duration-200 absolute inset-0 h-full w-full bg-gradient-to-t from-green-500/10 to-transparent pointer-events-none" />
                )}
                {index >= 4 && (
                  <div className="opacity-0 group-hover/feature:opacity-100 transition duration-200 absolute inset-0 h-full w-full bg-gradient-to-b from-green-500/10 to-transparent pointer-events-none" />
                )}
                <div className="mb-4 relative z-10 px-10 text-slate-400 group-hover/feature:text-green-400 transition-colors duration-200">
                  {item.icon}
                </div>
                <div className="text-base font-bold mb-2 relative z-10 px-10">
                  <div className="absolute left-0 inset-y-0 h-6 group-hover/feature:h-8 w-1 rounded-tr-full rounded-br-full bg-slate-700 group-hover/feature:bg-green-500 transition-all duration-200 origin-center" />
                  <span className="group-hover/feature:translate-x-2 transition duration-200 inline-block text-white">
                    {item.title}
                  </span>
                </div>
                <p className="text-sm text-slate-400 max-w-xs relative z-10 px-10 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Demo */}
        <section id="demo" className="py-20 lg:py-28 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">Veja o Você Agenda em ação</h2>
              <p className="text-lg text-slate-400 max-w-3xl mx-auto">Simule um agendamento completo — do serviço à confirmação no WhatsApp</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center max-w-5xl mx-auto">
              <div className="order-2 lg:order-1"><InteractiveDemo /></div>
              <div className="order-1 lg:order-2 space-y-6">
                {[
                  { color: 'text-green-400', bg: 'bg-green-400/10', icon: <Calendar className="w-6 h-6" />, title: 'Agendamento em 3 cliques', desc: 'Seu cliente escolhe serviço, data e horário sem precisar ligar ou mandar mensagem.' },
                  { color: 'text-blue-400', bg: 'bg-blue-400/10', icon: <MessageCircle className="w-6 h-6" />, title: 'Confirmação automática no WhatsApp', desc: 'Assim que o agendamento é feito, o cliente recebe confirmação e lembrete automático.' },
                  { color: 'text-purple-400', bg: 'bg-purple-400/10', icon: <CreditCard className="w-6 h-6" />, title: 'Pagamento antecipado integrado', desc: 'Receba via PIX ou cartão no momento do agendamento — sem inadimplência.' },
                  { color: 'text-yellow-400', bg: 'bg-yellow-400/10', icon: <Clock className="w-6 h-6" />, title: 'Dashboard em tempo real', desc: 'Veja todos os agendamentos, status e faturamento do dia em um painel limpo.' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className={`w-12 h-12 ${item.bg} rounded-xl flex items-center justify-center flex-shrink-0 ${item.color}`}>{item.icon}</div>
                    <div>
                      <h4 className="text-base font-semibold text-white mb-1">{item.title}</h4>
                      <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
                <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 text-base font-semibold rounded-xl"
                  onClick={() => navigate('/login', { state: { isSignUp: true } })}>
                  Começar grátis agora
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="py-20 lg:py-28 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">Profissionais que já transformaram seus negócios</h2>
              <p className="text-lg text-slate-400">Veja como outros profissionais aumentaram sua receita com o Você Agenda</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t, i) => (
                <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6 hover:border-slate-600 transition-all">
                  <div className="flex items-center mb-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center text-white font-bold mr-3">{t.avatar}</div>
                    <div>
                      <p className="font-semibold text-white text-sm">{t.name}</p>
                      <p className="text-xs text-slate-400">{t.profession}</p>
                    </div>
                  </div>
                  <div className="flex mb-3">{[...Array(t.rating)].map((_, j) => <Star key={j} className="w-4 h-4 text-yellow-400 fill-current" />)}</div>
                  <p className="text-slate-300 text-sm italic">"{t.text}"</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <PricingSection />

        {/* FAQ */}
        <FaqSection />

        {/* CTA */}
        <section className="py-20 lg:py-28 border-t border-slate-800 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-green-500/10 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">Pronto para revolucionar seu negócio?</h2>
            <p className="text-lg text-slate-400 mb-10">Junte-se a mais de 5.000 profissionais que já transformaram seus agendamentos</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 text-base font-semibold rounded-xl"
                onClick={() => navigate('/login', { state: { isSignUp: true } })}>
                <Shield className="w-5 h-5 mr-2" /> Começar grátis agora
              </Button>
              <Button size="lg" variant="outline" className="border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800 bg-transparent px-8 py-4 text-base rounded-xl">
                Falar com especialista
              </Button>
            </div>
            <p className="text-sm text-slate-500 mt-6">Sem compromisso • Cancele quando quiser • Suporte em português</p>
          </div>
        </section>

        <SharedFooter />
      </div>
    );
  } catch (error) {
    console.error('Erro ao renderizar LandingPage:', error);
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Você Agenda</h1>
          <p className="text-slate-400">Carregando página inicial...</p>
        </div>
      </div>
    );
  }
};

export default LandingPage;
