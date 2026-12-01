import React from 'react';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { Users, Target, Heart, Zap, Shield, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

const AboutPage = () => {
  const navigate = useNavigate();

  return (
    <InstitutionalLayout 
      title="Sobre Nós" 
      subtitle="Conheça a história e os valores que nos movem"
      heroIcon={<Users className="w-12 h-12 text-blue-600" />}
    >
      {/* Nossa História */}
      <section className="mb-16">
        <h2 className="text-3xl font-bold text-gray-900 mb-6">Nossa História</h2>
        <div className="prose prose-lg max-w-none">
          <p className="text-gray-600 leading-relaxed mb-4">
            O Você Agenda nasceu da necessidade real de profissionais autônomos e pequenos negócios que perdiam tempo e dinheiro com agendamentos manuais, faltas de clientes e processos desorganizados.
          </p>
          <p className="text-gray-600 leading-relaxed mb-4">
            Desenvolvido pela AB7DIGITAL, uma empresa especializada em soluções digitais inovadoras, o Você Agenda foi criado para simplificar a gestão de agendamentos e automatizar a comunicação com clientes através do WhatsApp.
          </p>
          <p className="text-gray-600 leading-relaxed">
            Hoje, ajudamos centenas de profissionais a economizar tempo, reduzir faltas e aumentar sua receita através de uma plataforma simples, eficiente e acessível.
          </p>
        </div>
      </section>

      {/* Missão, Visão e Valores */}
      <section className="mb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-blue-50 p-8 rounded-xl">
            <Target className="w-12 h-12 text-blue-600 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-3">Missão</h3>
            <p className="text-gray-600">
              Simplificar a gestão de agendamentos para profissionais autônomos e pequenos negócios, proporcionando ferramentas acessíveis e eficientes que aumentam produtividade e receita.
            </p>
          </div>

          <div className="bg-green-50 p-8 rounded-xl">
            <TrendingUp className="w-12 h-12 text-green-600 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-3">Visão</h3>
            <p className="text-gray-600">
              Ser a plataforma de agendamentos mais utilizada por profissionais autônomos no Brasil, reconhecida pela simplicidade, eficiência e impacto positivo nos negócios.
            </p>
          </div>

          <div className="bg-purple-50 p-8 rounded-xl">
            <Heart className="w-12 h-12 text-purple-600 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-3">Valores</h3>
            <ul className="text-gray-600 space-y-2">
              <li>• Simplicidade acima de tudo</li>
              <li>• Foco no cliente</li>
              <li>• Inovação constante</li>
              <li>• Transparência</li>
              <li>• Resultados reais</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Nossos Diferenciais */}
      <section className="mb-16">
        <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Por que escolher o Você Agenda?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex gap-4 p-6 bg-white border border-gray-200 rounded-lg hover:shadow-lg transition">
            <Zap className="w-8 h-8 text-yellow-500 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-gray-900 mb-2">Rápido e Fácil</h3>
              <p className="text-gray-600 text-sm">
                Configure sua agenda em minutos. Interface intuitiva que não requer treinamento.
              </p>
            </div>
          </div>

          <div className="flex gap-4 p-6 bg-white border border-gray-200 rounded-lg hover:shadow-lg transition">
            <Shield className="w-8 h-8 text-blue-500 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-gray-900 mb-2">Seguro e Confiável</h3>
              <p className="text-gray-600 text-sm">
                Seus dados protegidos com criptografia de ponta e backup automático.
              </p>
            </div>
          </div>

          <div className="flex gap-4 p-6 bg-white border border-gray-200 rounded-lg hover:shadow-lg transition">
            <Users className="w-8 h-8 text-green-500 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-gray-900 mb-2">Suporte Dedicado</h3>
              <p className="text-gray-600 text-sm">
                Equipe pronta para ajudar você a ter sucesso com a plataforma.
              </p>
            </div>
          </div>

          <div className="flex gap-4 p-6 bg-white border border-gray-200 rounded-lg hover:shadow-lg transition">
            <TrendingUp className="w-8 h-8 text-purple-500 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-gray-900 mb-2">Resultados Comprovados</h3>
              <p className="text-gray-600 text-sm">
                Redução média de 70% nas faltas e aumento de 40% na produtividade.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sobre a AB7DIGITAL */}
      <section className="mb-16 bg-gray-50 p-8 rounded-xl">
        <h2 className="text-3xl font-bold text-gray-900 mb-6">Sobre a AB7DIGITAL</h2>
        <p className="text-gray-600 leading-relaxed mb-4">
          A AB7DIGITAL SOLUÇÕES DIGITAIS LTDA (CNPJ: 65.354.836/0001-30) é uma empresa brasileira especializada no desenvolvimento de soluções digitais inovadoras para pequenos e médios negócios.
        </p>
        <p className="text-gray-600 leading-relaxed mb-4">
          Com foco em tecnologia acessível e resultados práticos, desenvolvemos ferramentas que realmente fazem diferença no dia a dia dos empreendedores brasileiros.
        </p>
        <p className="text-gray-600 leading-relaxed">
          Nosso compromisso é com a simplicidade, eficiência e o sucesso dos nossos clientes.
        </p>
      </section>

      {/* CTA Final */}
      <section className="text-center bg-gradient-to-r from-blue-600 to-purple-600 text-white p-12 rounded-2xl">
        <h2 className="text-3xl font-bold mb-4">Pronto para transformar seu negócio?</h2>
        <p className="text-xl mb-8 opacity-90">
          Junte-se a centenas de profissionais que já economizam tempo e aumentam receita com o Você Agenda
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button 
            size="lg" 
            className="bg-white text-blue-600 hover:bg-gray-100"
            onClick={() => navigate('/login', { state: { isSignUp: true } })}
          >
            Começar Gratuitamente
          </Button>
          <Button 
            size="lg" 
            variant="outline" 
            className="border-2 border-white text-white hover:bg-white/10"
            onClick={() => navigate('/plans')}
          >
            Ver Planos
          </Button>
        </div>
      </section>
    </InstitutionalLayout>
  );
};

export default AboutPage;
