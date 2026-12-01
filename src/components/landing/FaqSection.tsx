import React from 'react';
import FaqItem from './FaqItem';
import { motion } from 'framer-motion';
import { HelpCircle } from 'lucide-react';

const FaqSection: React.FC = () => {
  return (
    <section id="faq" className="py-20 lg:py-28 border-t border-slate-800 bg-[#0F172A]">
      <div className="container mx-auto px-4">
        <motion.div 
          className="text-center mb-16"
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="flex justify-center mb-6">
            <div className="p-3 rounded-full bg-green-500/10 border border-green-500/20">
              <HelpCircle className="h-10 w-10 text-green-400" />
            </div>
          </div>
          <h2 className="text-3xl lg:text-5xl font-bold mb-4 text-white">Perguntas Frequentes</h2>
          <p className="text-lg text-slate-400 max-w-3xl mx-auto">
            Tire suas dúvidas sobre o Você Agenda
          </p>
        </motion.div>
        <motion.div 
          className="max-w-3xl mx-auto"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <FaqItem
            question="Precisa instalar algum aplicativo?"
            answer="Não! O Você Agenda funciona 100% no navegador, em qualquer dispositivo. Seus clientes agendam pelo link personalizado, sem baixar nada."
          />
          <FaqItem
            question="Tem teste grátis?"
            answer="Sim! Você começa gratuitamente com até 10 agendamentos por mês, sem precisar de cartão de crédito. Quando quiser mais recursos, é só fazer upgrade."
          />
          <FaqItem
            question="Funciona no celular?"
            answer="Perfeitamente. O painel é responsivo e funciona em qualquer smartphone. Seus clientes também agendam direto pelo celular, sem complicação."
          />
          <FaqItem
            question="Como funciona a integração com WhatsApp?"
            answer="O Você Agenda envia automaticamente confirmações, lembretes e links de pagamento para seus clientes via WhatsApp — sem precisar do seu celular conectado o tempo todo."
          />
          <FaqItem
            question="Posso usar com minha equipe?"
            answer="Sim! Nos planos Pro e Super Plus você pode cadastrar múltiplos profissionais, cada um com sua própria agenda e disponibilidade."
          />
          <FaqItem
            question="Posso personalizar minha página de agendamento?"
            answer="Sim! Você define a URL, os serviços, horários, intervalos e até a aparência da sua página pública de agendamento."
          />
          <FaqItem
            question="Tem suporte em português?"
            answer="Claro! Nosso suporte é 100% em português, via chat e e-mail. Nos planos Pro e Super Plus o atendimento é prioritário."
          />
          <FaqItem
            question="Posso cancelar quando quiser?"
            answer="Sim, sem fidelidade e sem burocracia. Você cancela quando quiser direto pelo painel, sem precisar falar com ninguém."
          />
        </motion.div>
      </div>
    </section>
  );
};

export default FaqSection;
