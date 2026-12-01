// The exported code uses Tailwind CSS. Install Tailwind CSS in your dev environment to ensure all styles work.
import React, { useState } from "react";
interface LoginFormData {
  email: string;
  password: string;
}
const App: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginForm, setLoginForm] = useState<LoginFormData>({
    email: "",
    password: "",
  });
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle login logic here
    console.log("Login attempt:", loginForm);
    setShowLoginModal(false);
  };
  const handleForgotPassword = () => {
    // Handle forgot password logic
    console.log("Forgot password clicked");
  };
  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="fixed w-full bg-white shadow-md z-50">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center">
            <div className="text-blue-600 font-bold text-2xl">
              <span className="text-blue-800">Agenda</span>Livre
            </div>
          </div>
          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <a
              href="#funcionalidades"
              className="text-gray-700 hover:text-blue-600 font-medium"
            >
              Funcionalidades
            </a>
            <a
              href="#planos"
              className="text-gray-700 hover:text-blue-600 font-medium"
            >
              Planos
            </a>
            <a
              href="#depoimentos"
              className="text-gray-700 hover:text-blue-600 font-medium"
            >
              Depoimentos
            </a>
            <a
              href="#faq"
              className="text-gray-700 hover:text-blue-600 font-medium"
            >
              FAQ
            </a>
          </nav>
          <div className="hidden md:flex items-center space-x-4">
            <button
              id="loginButton"
              className="px-4 py-2 text-blue-600 font-medium hover:text-blue-800 transition cursor-pointer whitespace-nowrap !rounded-button"
              onClick={() => setShowLoginModal(true)}
            >
              Entrar
            </button>
            <button className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition shadow-sm cursor-pointer whitespace-nowrap !rounded-button">
              Cadastre-se Grátis
            </button>
          </div>
          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-gray-700 focus:outline-none cursor-pointer"
            onClick={toggleMenu}
          >
            <i
              className={`fas ${isMenuOpen ? "fa-times" : "fa-bars"} text-xl`}
            ></i>
          </button>
        </div>
        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 py-3 px-4">
            <nav className="flex flex-col space-y-3">
              <a
                href="#funcionalidades"
                className="text-gray-700 hover:text-blue-600 font-medium py-2"
              >
                Funcionalidades
              </a>
              <a
                href="#planos"
                className="text-gray-700 hover:text-blue-600 font-medium py-2"
              >
                Planos
              </a>
              <a
                href="#depoimentos"
                className="text-gray-700 hover:text-blue-600 font-medium py-2"
              >
                Depoimentos
              </a>
              <a
                href="#faq"
                className="text-gray-700 hover:text-blue-600 font-medium py-2"
              >
                FAQ
              </a>
              <div className="flex flex-col space-y-2 pt-2 border-t border-gray-100">
                <button className="px-4 py-2 text-blue-600 font-medium bg-blue-50 rounded-lg cursor-pointer whitespace-nowrap !rounded-button">
                  Entrar
                </button>
                <button className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg cursor-pointer whitespace-nowrap !rounded-button">
                  Cadastre-se Grátis
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>
      {/* Hero Section */}
      <section className="pt-24 md:pt-32 pb-16 md:pb-24 relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-transparent z-10"></div>
          <img
            src="https://readdy.ai/api/search-image?query=A%20modern%20professional%20workspace%20with%20a%20smartphone%20showing%20a%20scheduling%20app%2C%20calendar%20notifications%2C%20and%20WhatsApp%20messages.%20The%20scene%20includes%20a%20stylish%20desk%20with%20minimal%20office%20supplies%2C%20soft%20natural%20lighting%2C%20and%20a%20clean%2C%20airy%20atmosphere%20with%20blue%20accents&width=800&height=600&seq=hero1&orientation=landscape"
            alt="Agenda Livre em ação"
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Automatize seus agendamentos com WhatsApp integrado
            </h1>
            <p className="text-xl text-gray-700 mb-8">
              Aumente sua receita, reduza faltas e gerencie seu negócio com a
              solução completa de agendamentos online com automação via
              WhatsApp.
            </p>
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <button className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition shadow-lg cursor-pointer whitespace-nowrap !rounded-button">
                Começar Gratuitamente
              </button>
              <button className="px-6 py-3 bg-white text-blue-600 font-medium rounded-lg border border-blue-200 hover:bg-blue-50 transition shadow-sm cursor-pointer whitespace-nowrap !rounded-button">
                <i className="fas fa-play-circle mr-2"></i> Ver demonstração
              </button>
            </div>
            <div className="mt-8 flex items-center text-gray-600">
              <div className="flex -space-x-2 mr-3">
                <img
                  src="https://readdy.ai/api/search-image?query=Professional%20headshot%20of%20a%20smiling%20young%20woman%20with%20brown%20hair%20against%20a%20neutral%20blue%20background%2C%20business%20casual%20attire%2C%20warm%20friendly%20expression%2C%20high%20quality%20portrait&width=60&height=60&seq=user1&orientation=squarish"
                  alt="Usuário"
                  className="w-8 h-8 rounded-full border-2 border-white"
                />
                <img
                  src="https://readdy.ai/api/search-image?query=Professional%20headshot%20of%20a%20smiling%20middle-aged%20man%20with%20short%20dark%20hair%20against%20a%20neutral%20blue%20background%2C%20business%20casual%20attire%2C%20confident%20expression%2C%20high%20quality%20portrait&width=60&height=60&seq=user2&orientation=squarish"
                  alt="Usuário"
                  className="w-8 h-8 rounded-full border-2 border-white"
                />
                <img
                  src="https://readdy.ai/api/search-image?query=Professional%20headshot%20of%20a%20smiling%20young%20woman%20with%20blonde%20hair%20against%20a%20neutral%20blue%20background%2C%20business%20casual%20attire%2C%20approachable%20expression%2C%20high%20quality%20portrait&width=60&height=60&seq=user3&orientation=squarish"
                  alt="Usuário"
                  className="w-8 h-8 rounded-full border-2 border-white"
                />
              </div>
              <span className="text-sm">
                Mais de 5.000 profissionais já utilizam
              </span>
            </div>
          </div>
        </div>
      </section>
      {/* Benefícios Section */}
      <section id="funcionalidades" className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Transforme seu negócio com o Agenda Livre
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Uma solução completa que automatiza seus agendamentos e impulsiona
              seus resultados
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-6 border border-gray-100">
              <div className="w-14 h-14 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-calendar-check text-blue-600 text-2xl"></i>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Agendamento Simplificado
              </h3>
              <p className="text-gray-600">
                Interface intuitiva para seus clientes agendarem serviços em
                poucos cliques, 24 horas por dia, 7 dias por semana.
              </p>
            </div>
            {/* Card 2 */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-6 border border-gray-100">
              <div className="w-14 h-14 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fab fa-whatsapp text-green-600 text-2xl"></i>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Automação via WhatsApp
              </h3>
              <p className="text-gray-600">
                Confirmações, lembretes e reagendamentos automáticos via
                WhatsApp, reduzindo faltas em até 80%.
              </p>
            </div>
            {/* Card 3 */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-6 border border-gray-100">
              <div className="w-14 h-14 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-credit-card text-purple-600 text-2xl"></i>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Pagamento Online
              </h3>
              <p className="text-gray-600">
                Receba pagamentos antecipados com Mercado Pago e PagSeguro,
                garantindo sua receita mesmo em caso de faltas.
              </p>
            </div>
            {/* Card 4 */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-6 border border-gray-100">
              <div className="w-14 h-14 bg-yellow-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-chart-line text-yellow-600 text-2xl"></i>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Dashboard Completo
              </h3>
              <p className="text-gray-600">
                Visualize métricas importantes, agendamentos e financeiro em um
                painel intuitivo e personalizável.
              </p>
            </div>
            {/* Card 5 */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-6 border border-gray-100">
              <div className="w-14 h-14 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-clock text-red-600 text-2xl"></i>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Gestão de Disponibilidade
              </h3>
              <p className="text-gray-600">
                Configure horários de atendimento, intervalos, folgas e feriados
                com facilidade e flexibilidade.
              </p>
            </div>
            {/* Card 6 */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-6 border border-gray-100">
              <div className="w-14 h-14 bg-teal-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-cog text-teal-600 text-2xl"></i>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Personalização Completa
              </h3>
              <p className="text-gray-600">
                Adapte o sistema ao seu negócio com URL personalizada, serviços
                categorizados e configurações avançadas.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* Demonstração Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="lg:w-1/2">
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Interface intuitiva para você e seus clientes
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                O Agenda Livre foi desenvolvido pensando na experiência tanto do
                profissional quanto do cliente. Com interfaces amigáveis e
                processos simplificados, você terá:
              </p>
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <i className="fas fa-check-circle text-blue-600"></i>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">
                      Dashboard completo
                    </h3>
                    <p className="text-gray-600">
                      Visualize agendamentos, métricas e financeiro em um só
                      lugar.
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <i className="fas fa-check-circle text-blue-600"></i>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">
                      Agendamento em 3 passos
                    </h3>
                    <p className="text-gray-600">
                      Seus clientes escolhem serviço, data/hora e confirmam em
                      segundos.
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <i className="fas fa-check-circle text-blue-600"></i>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">
                      Automação WhatsApp
                    </h3>
                    <p className="text-gray-600">
                      Notificações automáticas reduzem faltas e otimizam seu
                      tempo.
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <i className="fas fa-check-circle text-blue-600"></i>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">
                      Gestão financeira
                    </h3>
                    <p className="text-gray-600">
                      Acompanhe pagamentos, gere relatórios e tenha controle
                      total.
                    </p>
                  </div>
                </div>
              </div>
              <button className="mt-8 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition shadow cursor-pointer whitespace-nowrap !rounded-button">
                Experimentar Gratuitamente
              </button>
            </div>
            <div className="lg:w-1/2 relative">
              <div className="bg-white rounded-xl shadow-xl overflow-hidden">
                <img
                  src="https://readdy.ai/api/search-image?query=Modern%20dashboard%20interface%20showing%20calendar%20scheduling%20app%20with%20appointments%2C%20metrics%2C%20and%20WhatsApp%20integration.%20Clean%20design%20with%20blue%20accent%20colors%2C%20showing%20a%20weekly%20calendar%20view%2C%20appointment%20cards%2C%20and%20financial%20metrics%20on%20a%20computer%20screen&width=600&height=400&seq=dashboard&orientation=landscape"
                  alt="Dashboard Agenda Livre"
                  className="w-full h-auto"
                />
              </div>
              <div className="absolute -bottom-6 -right-6 bg-white rounded-lg shadow-lg p-4 max-w-xs">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <img
                      src="https://readdy.ai/api/search-image?query=Professional%20headshot%20of%20a%20smiling%20woman%20with%20dark%20hair%20against%20a%20neutral%20blue%20background%2C%20business%20casual%20attire%2C%20warm%20friendly%20expression%2C%20high%20quality%20portrait&width=60&height=60&seq=testimonial1&orientation=squarish"
                      alt="Usuário"
                      className="w-10 h-10 rounded-full"
                    />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-gray-600">
                      "Reduzi minhas faltas em 75% e aumentei minha receita em
                      30% com o Agenda Livre!"
                    </p>
                    <p className="text-xs font-medium text-gray-900 mt-1">
                      Ana Silva, Fisioterapeuta
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Planos Section */}
      <section id="planos" className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Escolha o plano ideal para seu negócio
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Temos opções para profissionais em qualquer estágio, desde
              iniciantes até negócios estabelecidos
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Plano Free */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition border border-gray-200 overflow-hidden">
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Free</h3>
                <p className="text-gray-600 mb-4">Ideal para começar</p>
                <div className="flex items-baseline mb-6">
                  <span className="text-4xl font-bold text-gray-900">R$0</span>
                  <span className="text-gray-600 ml-2">/mês</span>
                </div>
                <ul className="space-y-3 mb-6">
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">
                      Até 20 agendamentos/mês
                    </span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Agenda online</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Lembretes básicos</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">1 serviço</span>
                  </li>
                  <li className="flex items-start text-gray-400">
                    <i className="fas fa-times mt-1 mr-2"></i>
                    <span>Automação WhatsApp</span>
                  </li>
                  <li className="flex items-start text-gray-400">
                    <i className="fas fa-times mt-1 mr-2"></i>
                    <span>Pagamentos online</span>
                  </li>
                </ul>
                <button className="w-full px-4 py-2 border border-blue-600 text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition cursor-pointer whitespace-nowrap !rounded-button">
                  Começar Grátis
                </button>
              </div>
            </div>
            {/* Plano Start */}
            <div className="bg-white rounded-xl shadow-lg border-2 border-blue-500 overflow-hidden relative transform scale-105">
              <div className="bg-blue-500 text-white text-center py-1 text-sm font-medium">
                MAIS POPULAR
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Start</h3>
                <p className="text-gray-600 mb-4">
                  Para profissionais em crescimento
                </p>
                <div className="flex items-baseline mb-6">
                  <span className="text-4xl font-bold text-gray-900">R$49</span>
                  <span className="text-gray-600 ml-2">/mês</span>
                </div>
                <ul className="space-y-3 mb-6">
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">
                      Agendamentos ilimitados
                    </span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Automação WhatsApp</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Pagamentos online</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Até 10 serviços</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Relatórios básicos</span>
                  </li>
                  <li className="flex items-start text-gray-400">
                    <i className="fas fa-times mt-1 mr-2"></i>
                    <span>URL personalizada</span>
                  </li>
                </ul>
                <button className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition shadow cursor-pointer whitespace-nowrap !rounded-button">
                  Assinar Start
                </button>
              </div>
            </div>
            {/* Plano Pro */}
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition border border-gray-200 overflow-hidden">
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Pro</h3>
                <p className="text-gray-600 mb-4">
                  Para negócios estabelecidos
                </p>
                <div className="flex items-baseline mb-6">
                  <span className="text-4xl font-bold text-gray-900">R$99</span>
                  <span className="text-gray-600 ml-2">/mês</span>
                </div>
                <ul className="space-y-3 mb-6">
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Tudo do plano Start</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Serviços ilimitados</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">URL personalizada</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Relatórios avançados</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">
                      Múltiplos profissionais
                    </span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-500 mt-1 mr-2"></i>
                    <span className="text-gray-600">Suporte prioritário</span>
                  </li>
                </ul>
                <button className="w-full px-4 py-2 bg-gray-800 text-white font-medium rounded-lg hover:bg-gray-900 transition cursor-pointer whitespace-nowrap !rounded-button">
                  Assinar Pro
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Depoimentos Section */}
      <section id="depoimentos" className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              O que nossos clientes dizem
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Profissionais de diversas áreas já transformaram seus negócios com
              o Agenda Livre
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Depoimento 1 */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-center mb-4">
                <img
                  src="https://readdy.ai/api/search-image?query=Professional%20headshot%20of%20a%20smiling%20middle-aged%20woman%20with%20short%20brown%20hair%20against%20a%20neutral%20blue%20background%2C%20business%20casual%20attire%2C%20warm%20friendly%20expression%2C%20high%20quality%20portrait&width=80&height=80&seq=testimonial2&orientation=squarish"
                  alt="Cliente"
                  className="w-12 h-12 rounded-full mr-4"
                />
                <div>
                  <h4 className="font-medium text-gray-900">Mariana Costa</h4>
                  <p className="text-sm text-gray-600">Esteticista</p>
                </div>
              </div>
              <p className="text-gray-600 mb-4">
                "Desde que comecei a usar o Agenda Livre, reduzi as faltas em
                80% e aumentei minha receita mensal em quase 30%. A automação
                via WhatsApp é simplesmente fantástica!"
              </p>
              <div className="flex text-yellow-400">
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
              </div>
            </div>
            {/* Depoimento 2 */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-center mb-4">
                <img
                  src="https://readdy.ai/api/search-image?query=Professional%20headshot%20of%20a%20smiling%20man%20in%20his%2030s%20with%20glasses%20against%20a%20neutral%20blue%20background%2C%20business%20casual%20attire%2C%20confident%20expression%2C%20high%20quality%20portrait&width=80&height=80&seq=testimonial3&orientation=squarish"
                  alt="Cliente"
                  className="w-12 h-12 rounded-full mr-4"
                />
                <div>
                  <h4 className="font-medium text-gray-900">
                    Ricardo Oliveira
                  </h4>
                  <p className="text-sm text-gray-600">Fisioterapeuta</p>
                </div>
              </div>
              <p className="text-gray-600 mb-4">
                "O sistema de pagamento antecipado mudou meu negócio. Agora
                recebo mesmo quando o cliente falta e tenho muito mais controle
                sobre minha agenda e finanças."
              </p>
              <div className="flex text-yellow-400">
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
              </div>
            </div>
            {/* Depoimento 3 */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-center mb-4">
                <img
                  src="https://readdy.ai/api/search-image?query=Professional%20headshot%20of%20a%20smiling%20young%20woman%20with%20long%20black%20hair%20against%20a%20neutral%20blue%20background%2C%20business%20casual%20attire%2C%20friendly%20expression%2C%20high%20quality%20portrait&width=80&height=80&seq=testimonial4&orientation=squarish"
                  alt="Cliente"
                  className="w-12 h-12 rounded-full mr-4"
                />
                <div>
                  <h4 className="font-medium text-gray-900">Juliana Santos</h4>
                  <p className="text-sm text-gray-600">Psicóloga</p>
                </div>
              </div>
              <p className="text-gray-600 mb-4">
                "A interface é super intuitiva tanto para mim quanto para meus
                pacientes. Os lembretes automáticos via WhatsApp são essenciais
                para manter a agenda organizada."
              </p>
              <div className="flex text-yellow-400">
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star"></i>
                <i className="fas fa-star-half-alt"></i>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* FAQ Section */}
      <section id="faq" className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Perguntas Frequentes
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Tire suas dúvidas sobre o Agenda Livre
            </p>
          </div>
          <div className="max-w-3xl mx-auto">
            <FaqItem
              question="Como funciona a integração com WhatsApp?"
              answer="O Agenda Livre se conecta ao WhatsApp através da Evolution API, enviando automaticamente lembretes, confirmações e links de pagamento para seus clientes. Tudo isso sem precisar do seu celular conectado."
            />
            <FaqItem
              question="Preciso ter conhecimento técnico para usar?"
              answer="Não! O sistema foi desenvolvido para ser extremamente intuitivo. Você consegue configurar tudo em poucos minutos, mesmo sem experiência técnica."
            />
            <FaqItem
              question="Como funciona o pagamento online?"
              answer="Integramos com Mercado Pago e PagSeguro. Seus clientes podem pagar no momento do agendamento ou através de links enviados automaticamente via WhatsApp."
            />
            <FaqItem
              question="Posso personalizar minha agenda?"
              answer="Sim! Você pode configurar seus horários de atendimento, intervalos, folgas, feriados e até mesmo definir uma URL personalizada para sua agenda pública."
            />
            <FaqItem
              question="O que acontece se eu ultrapassar o limite do meu plano?"
              answer="Você receberá notificações quando estiver próximo do limite. Se ultrapassar, poderá fazer upgrade para um plano superior ou aguardar a renovação mensal."
            />
            <FaqItem
              question="Posso cancelar a assinatura a qualquer momento?"
              answer="Sim! Não há fidelidade. Você pode cancelar sua assinatura quando quiser, mas esperamos que esteja tão satisfeito que não queira cancelar."
            />
          </div>
        </div>
      </section>
      {/* CTA Section */}
      <section className="py-16 bg-blue-600">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-6">
            Pronto para transformar seu negócio?
          </h2>
          <p className="text-xl text-blue-100 max-w-3xl mx-auto mb-8">
            Comece agora mesmo a automatizar seus agendamentos e reduzir faltas
            com o Agenda Livre
          </p>
          <div className="flex flex-col sm:flex-row justify-center space-y-4 sm:space-y-0 sm:space-x-4">
            <button className="px-8 py-3 bg-white text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition shadow-lg cursor-pointer whitespace-nowrap !rounded-button">
              Começar Gratuitamente
            </button>
            <button className="px-8 py-3 bg-blue-700 text-white font-medium rounded-lg border border-blue-400 hover:bg-blue-800 transition cursor-pointer whitespace-nowrap !rounded-button">
              Agendar Demonstração
            </button>
          </div>
        </div>
      </section>
      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="text-white font-bold text-2xl mb-4">
                <span className="text-blue-400">Agenda</span>Livre
              </div>
              <p className="mb-4">
                Solução completa de agendamentos com automação via WhatsApp.
              </p>
              <div className="flex space-x-4">
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition cursor-pointer"
                >
                  <i className="fab fa-facebook-f"></i>
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition cursor-pointer"
                >
                  <i className="fab fa-instagram"></i>
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition cursor-pointer"
                >
                  <i className="fab fa-linkedin-in"></i>
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition cursor-pointer"
                >
                  <i className="fab fa-youtube"></i>
                </a>
              </div>
            </div>
            <div>
              <h4 className="text-white font-medium text-lg mb-4">Produto</h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#funcionalidades"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Funcionalidades
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Planos
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Integrações
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Novidades
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Roadmap
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-medium text-lg mb-4">Suporte</h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="https://readdy.ai/home/791627e8-39c7-46db-974d-29681928bdcb/22c4fd3b-ca74-4d87-b037-820a1f2e7c14"
                    data-readdy="true"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Central de Ajuda
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Tutoriais
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Contato
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Status
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-medium text-lg mb-4">Empresa</h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Sobre nós
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Blog
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Carreiras
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Termos de Uso
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="hover:text-white transition cursor-pointer"
                  >
                    Privacidade
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p>&copy; 2025 Agenda Livre. Todos os direitos reservados.</p>
            <div className="flex space-x-4 mt-4 md:mt-0">
              <i className="fab fa-cc-visa text-2xl"></i>
              <i className="fab fa-cc-mastercard text-2xl"></i>
              <i className="fab fa-cc-amex text-2xl"></i>
              <i className="fab fa-paypal text-2xl"></i>
            </div>
          </div>
        </div>
      </footer>
      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-8 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Entrar</h2>
              <button
                onClick={() => setShowLoginModal(false)}
                className="text-gray-500 hover:text-gray-700 transition"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                  placeholder="Seu email"
                  value={loginForm.email}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, email: e.target.value })
                  }
                />
              </div>
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Senha
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                  placeholder="Sua senha"
                  value={loginForm.password}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, password: e.target.value })
                  }
                />
              </div>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-sm text-blue-600 hover:text-blue-800 transition"
              >
                Esqueci minha senha
              </button>
              <button
                type="submit"
                className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition shadow-sm cursor-pointer whitespace-nowrap !rounded-button"
              >
                Entrar
              </button>
            </form>
            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Ainda não tem uma conta?{" "}
                <button
                  onClick={() => {
                    setShowLoginModal(false);
                    // Add navigation to registration page or show registration modal
                  }}
                  className="text-blue-600 font-medium hover:text-blue-800 transition"
                >
                  Cadastre-se
                </button>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
// FAQ Item Component
const FaqItem: React.FC<{ question: string; answer: string }> = ({
  question,
  answer,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-gray-200 py-4">
      <button
        className="flex justify-between items-center w-full text-left focus:outline-none cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <h3 className="text-lg font-medium text-gray-900">{question}</h3>
        <i
          className={`fas ${isOpen ? "fa-chevron-up" : "fa-chevron-down"} text-blue-600`}
        ></i>
      </button>
      {isOpen && <div className="mt-3 text-gray-600">{answer}</div>}
    </div>
  );
};
export default App;
