import React from 'react';
import { Calendar, Shield, Lock, CreditCard } from 'lucide-react';

const SharedFooter: React.FC = () => {
  return (
    <footer className="bg-gray-900 text-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="lg:col-span-1">
            <img 
              src="/Logo_VoceAgenda.svg" 
              alt="Você Agenda" 
              className="h-8 w-auto mb-4" 
              loading="eager"
            />
            <p className="text-gray-400 mb-4 text-sm leading-relaxed">
              A plataforma que conecta profissionais aos seus clientes através do WhatsApp.
            </p>
          </div>

          {/* Produto */}
          <div>
            <h4 className="text-white font-medium text-lg mb-4">Produto</h4>
            <ul className="space-y-2">
              <li><a href="/#features" className="text-gray-400 hover:text-white transition">Funcionalidades</a></li>
              <li><a href="/plans" className="text-gray-400 hover:text-white transition">Planos</a></li>
              <li><a href="/integrations" className="text-gray-400 hover:text-white transition">Integrações</a></li>
              <li><a href="/news" className="text-gray-400 hover:text-white transition">Novidades</a></li>
              <li><a href="/roadmap" className="text-gray-400 hover:text-white transition">Roadmap</a></li>
            </ul>
          </div>

          {/* Suporte */}
          <div>
            <h4 className="text-white font-medium text-lg mb-4">Suporte</h4>
            <ul className="space-y-2">
              <li><a href="/help" className="text-gray-400 hover:text-white transition">Central de Ajuda</a></li>
              <li><a href="/tutorials" className="text-gray-400 hover:text-white transition">Tutoriais</a></li>
              <li><a href="mailto:contato@voceagenda.app" className="text-gray-400 hover:text-white transition">contato@voceagenda.app</a></li>
              <li><a href="https://wa.me/5579999811098" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition">(79) 9 9981-1098</a></li>
              <li><a href="/status" className="text-gray-400 hover:text-white transition">Status</a></li>
            </ul>
          </div>

          {/* Empresa */}
          <div>
            <h4 className="text-white font-medium text-lg mb-4">Empresa</h4>
            <ul className="space-y-2">
              <li><a href="/sobre-nos" className="text-gray-400 hover:text-white transition">Sobre nós</a></li>
              <li><a href="/blog" className="text-gray-400 hover:text-white transition">Blog</a></li>
              <li><a href="/careers" className="text-gray-400 hover:text-white transition">Carreiras</a></li>
              <li><a href="/terms" className="text-gray-400 hover:text-white transition">Termos de Uso</a></li>
              <li><a href="/privacy" className="text-gray-400 hover:text-white transition">Privacidade</a></li>
              <li><a href="/cookies" className="text-gray-400 hover:text-white transition">Cookies</a></li>
              <li><a href="/lgpd" className="text-gray-400 hover:text-white transition">LGPD</a></li>
              <li><a href="/refunds" className="text-gray-400 hover:text-white transition">Cancelamento e Reembolso</a></li>
              <li><a href="/sla" className="text-gray-400 hover:text-white transition">SLA</a></li>
            </ul>
          </div>
        </div>

        {/* Security Badges */}
        <div className="border-t border-gray-800 mt-12 pt-8 pb-8">
          <div className="flex flex-col md:flex-row justify-center items-center gap-6 md:gap-12">
            <div className="group flex items-center space-x-3 bg-gray-900/80 px-5 py-3 rounded-xl border border-gray-700 hover:border-[#F38020] transition-all duration-300">
              <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Cloudflare_Logo.svg/320px-Cloudflare_Logo.svg.png" alt="Cloudflare" className="h-6 w-auto opacity-90 group-hover:opacity-100 transition-opacity" />
              <div className="h-8 w-px bg-gray-700 mx-2" />
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Protection</span>
                <span className="text-xs font-bold text-white flex items-center gap-1"><Shield className="w-3 h-3 text-[#F38020]" /> DDoS & WAF</span>
              </div>
            </div>
            <div className="group flex items-center space-x-3 bg-gray-900/80 px-5 py-3 rounded-xl border border-gray-700 hover:border-green-500 transition-all duration-300">
              <div className="bg-green-500/10 p-1.5 rounded-lg group-hover:bg-green-500/20 transition-colors">
                <Lock className="w-6 h-6 text-green-500" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Connection</span>
                <span className="text-xs font-bold text-white">256-bit SSL</span>
              </div>
            </div>
            <div className="group flex items-center space-x-3 bg-gray-900/80 px-5 py-3 rounded-xl border border-gray-700 hover:border-[#635BFF] transition-all duration-300">
              <div className="bg-[#635BFF] px-3 py-1.5 rounded">
                <svg className="h-4 w-auto" viewBox="0 0 60 25" fill="white" xmlns="http://www.w3.org/2000/svg">
                  <path d="M59.64 14.28h-8.06c.19 1.93 1.6 2.55 3.2 2.55 1.64 0 2.96-.37 4.05-.95v3.32a8.33 8.33 0 0 1-4.56 1.1c-4.01 0-6.83-2.5-6.83-7.48 0-4.19 2.39-7.52 6.3-7.52 3.92 0 5.96 3.28 5.96 7.5 0 .4-.04 1.26-.06 1.48zm-5.92-5.62c-1.03 0-2.17.73-2.17 2.58h4.25c0-1.85-1.07-2.58-2.08-2.58zM40.95 20.3c-1.44 0-2.32-.6-2.9-1.04l-.02 4.63-4.12.87V5.57h3.76l.08 1.02a4.7 4.7 0 0 1 3.23-1.29c2.9 0 5.62 2.6 5.62 7.4 0 5.23-2.7 7.6-5.65 7.6zM40 8.95c-.95 0-1.54.34-1.97.81l.02 6.12c.4.44.98.78 1.95.78 1.52 0 2.54-1.65 2.54-3.87 0-2.15-1.04-3.84-2.54-3.84zM28.24 5.57h4.13v14.44h-4.13V5.57zm0-4.7L32.37 0v3.36l-4.13.88V.88zm-4.32 9.35v9.79H19.8V5.57h3.7l.12 1.22c1-1.77 3.07-1.41 3.62-1.22v3.79c-.52-.17-2.29-.43-3.32.86zm-8.55 4.72c0 2.43 2.6 1.68 3.12 1.46v3.36c-.55.3-1.54.54-2.89.54a4.15 4.15 0 0 1-4.27-4.24l.01-13.17 4.02-.86v3.54h3.14V9.1h-3.13v5.85zm-4.91.7c0 2.97-2.31 4.66-5.73 4.66a11.2 11.2 0 0 1-4.46-.93v-3.93c1.38.75 3.1 1.31 4.46 1.31.92 0 1.53-.24 1.53-1C6.26 13.77 0 14.51 0 9.95 0 7.04 2.28 5.3 5.62 5.3c1.36 0 2.72.2 4.09.75v3.88a9.23 9.23 0 0 0-4.1-1.06c-.86 0-1.44.25-1.44.9 0 1.85 6.29.97 6.29 5.88z" fillRule="evenodd"/>
                </svg>
              </div>
              <div className="h-8 w-px bg-gray-700 mx-2" />
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Payments</span>
                <span className="text-xs font-bold text-white flex items-center gap-1"><CreditCard className="w-3 h-3 text-[#635BFF]" /> PCI Certified</span>
              </div>
            </div>
          </div>
          <div className="text-center mt-6">
            <p className="text-xs text-gray-500">Sua segurança é nossa prioridade. Monitoramento 24/7 ativo.</p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8 mt-8">
          <div className="flex flex-col items-center gap-4">
            <div className="text-center">
              <p className="text-gray-400 text-sm">
                &copy; {new Date().getFullYear()} Você Agenda - AB7DIGITAL | CNPJ: 65.354.836/0001-30 | Todos os direitos Reservados
              </p>
            </div>
            <div className="flex space-x-4">
              <i className="fab fa-cc-visa text-2xl text-gray-400" />
              <i className="fab fa-cc-mastercard text-2xl text-gray-400" />
              <i className="fab fa-cc-amex text-2xl text-gray-400" />
              <i className="fab fa-paypal text-2xl text-gray-400" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default SharedFooter;
