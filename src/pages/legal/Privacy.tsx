import * as React from "react";
import { Shield } from "lucide-react";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { legalProse } from "@/components/legal/legal-classes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const updatedAt = "25/02/2026";

const toc = [
  { id: "controlador", label: "1. Identificação do controlador" },
  { id: "papeis", label: "2. Papéis LGPD" },
  { id: "dados", label: "3. Dados pessoais tratados" },
  { id: "finalidades", label: "4. Finalidades" },
  { id: "bases", label: "5. Bases legais" },
  { id: "compartilhamento", label: "6. Compartilhamento" },
  { id: "suboperadores", label: "7. Suboperadores" },
  { id: "retencao", label: "8. Retenção e descarte" },
  { id: "direitos", label: "9. Direitos do titular" },
  { id: "seguranca", label: "10. Segurança" },
  { id: "incidentes", label: "11. Incidentes" },
  { id: "transferencia", label: "12. Transferência internacional" },
  { id: "dpa", label: "13. DPA simplificado" },
  { id: "atualizacoes", label: "14. Atualizações" },
];

export default function Privacy() {
  return (
    <LegalLayout
      title="Política de Privacidade"
      subtitle="Como o Você Agenda coleta, usa, compartilha e protege seus dados pessoais, em conformidade com a LGPD (Lei 13.709/2018)."
      updatedAt={updatedAt}
      items={toc}
    >
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertTitle>LGPD — Lei Geral de Proteção de Dados</AlertTitle>
        <AlertDescription>
          Não vendemos dados pessoais. Você pode exercer seus direitos a qualquer momento pelo canal{" "}
          <a href="mailto:privacidade@ab7digital.com.br" className="underline">privacidade@ab7digital.com.br</a>.
          Veja também a página <a href="/lgpd" className="underline">LGPD — Seus Direitos</a>.
        </AlertDescription>
      </Alert>

      <Separator className="my-6" />

      <div className={legalProse}>
        <h2 id="controlador" className="scroll-mt-24">1. Identificação do controlador e contato</h2>
        <p>
          <strong>AB7DIGITAL SOLUCOES DIGITAIS LTDA — CNPJ 65.354.836/0001-30</strong><br />
          Contato LGPD/Privacidade (Encarregado/DPO): <a href="mailto:privacidade@ab7digital.com.br">privacidade@ab7digital.com.br</a>
        </p>

        <h2 id="papeis" className="scroll-mt-24">2. Papéis LGPD (Controladora x Operadora)</h2>
        <ul>
          <li>Em relação a dados de conta, faturamento, suporte, segurança e marketing próprio, a AB7DIGITAL atua como <strong>Controladora</strong>.</li>
          <li>Em relação a dados inseridos pelo assinante sobre seus clientes (agendamentos, contatos, mensagens e histórico), a AB7DIGITAL atua como <strong>Operadora</strong>, tratando esses dados em nome do assinante.</li>
        </ul>

        <h2 id="dados" className="scroll-mt-24">3. Titulares e categorias de dados pessoais</h2>
        <p><strong>Titulares:</strong> (i) usuários da conta; (ii) clientes/contatos do assinante; (iii) representantes/administradores da empresa contratante (B2B).</p>
        <p><strong>Dados tratados (exemplos):</strong></p>
        <ul>
          <li><strong>Conta e cadastro:</strong> nome, e-mail, telefone, empresa, perfis/permissões, credenciais (armazenadas de forma protegida).</li>
          <li><strong>Operacionais:</strong> serviços, agenda, agendamentos, dados de clientes, histórico, logs de ações.</li>
          <li><strong>Comunicações:</strong> registros de envios (metadados, status e logs).</li>
          <li><strong>Pagamentos (Stripe):</strong> status, identificadores de transação, datas, valores, eventos de pagamento.</li>
          <li><strong>Dados técnicos:</strong> IP, dispositivo, navegador, cookies, eventos de segurança, métricas.</li>
        </ul>

        <h2 id="finalidades" className="scroll-mt-24">4. Finalidades do tratamento</h2>
        <ul>
          <li>criar e gerenciar contas e assinaturas;</li>
          <li>executar agendamentos e automações;</li>
          <li>suportar atendimento e operação;</li>
          <li>segurança, prevenção a fraudes, auditoria e continuidade;</li>
          <li>cumprir obrigações legais/regulatórias;</li>
          <li>melhoria do produto e análises internas.</li>
        </ul>

        <h2 id="bases" className="scroll-mt-24">5. Bases legais (resumo)</h2>
        <ul>
          <li><strong>Execução de contrato:</strong> criação de conta, prestação do serviço e suporte.</li>
          <li><strong>Legítimo interesse:</strong> segurança, prevenção a fraudes, melhoria e métricas internas (com salvaguardas).</li>
          <li><strong>Consentimento:</strong> cookies não essenciais e comunicações de marketing quando exigido.</li>
          <li><strong>Obrigação legal/regulatória:</strong> retenções fiscais/contábeis e cooperação com autoridades.</li>
        </ul>

        <h2 id="compartilhamento" className="scroll-mt-24">6. Compartilhamento e terceiros</h2>
        <p>Podemos compartilhar dados com:</p>
        <ul>
          <li><strong>Stripe</strong> (pagamentos e antifraude);</li>
          <li>provedores de infraestrutura/hospedagem, banco de dados, monitoramento e logs;</li>
          <li>provedores de e-mail/mensageria e integrações ativadas pelo usuário;</li>
          <li>ferramentas de suporte (tickets/atendimento).</li>
        </ul>
        <p>Compartilhamos apenas o necessário para prestação do serviço e segurança. <strong>Não vendemos dados pessoais.</strong></p>

        <h2 id="suboperadores" className="scroll-mt-24">7. Suboperadores e transparência</h2>
        <p>
          Podemos utilizar provedores de: (i) hospedagem/infra; (ii) banco de dados; (iii) observabilidade/monitoramento;
          (iv) e-mail/mensageria; (v) pagamentos/antifraude; (vi) suporte/tickets. Mediante solicitação (especialmente B2B),
          podemos informar lista atualizada de suboperadores relevantes.
        </p>

        <h2 id="retencao" className="scroll-mt-24">8. Retenção e descarte</h2>
        <p>
          Reteremos dados pelo tempo necessário para prestação do serviço, cumprimento de obrigações legais e resolução de
          disputas/segurança. Após, podemos excluir ou anonimizar quando aplicável e tecnicamente viável.
        </p>

        <h2 id="direitos" className="scroll-mt-24">9. Direitos do titular</h2>
        <p>
          Você pode solicitar: confirmação de tratamento, acesso, correção, anonimização/eliminação quando aplicável,
          portabilidade, informação sobre compartilhamento e revogação de consentimento.<br />
          Canal: <a href="mailto:privacidade@ab7digital.com.br">privacidade@ab7digital.com.br</a>
        </p>
        <p>Veja a página <a href="/lgpd">LGPD — Seus Direitos</a> para detalhes.</p>

        <h2 id="seguranca" className="scroll-mt-24">10. Segurança</h2>
        <p>
          Adotamos medidas técnicas e administrativas razoáveis (controle de acesso, logs, proteção de sessão, segregação
          por permissões). Nenhum sistema é 100% inviolável.
        </p>

        <h2 id="incidentes" className="scroll-mt-24">11. Incidentes de segurança</h2>
        <p>
          Em caso de incidente relevante, adotaremos medidas para mitigação, investigação e, quando aplicável, comunicação
          a titulares/autoridades e cooperação com o Contratante, nos termos da legislação.
        </p>

        <h2 id="transferencia" className="scroll-mt-24">12. Transferência internacional</h2>
        <p>
          Pode ocorrer ao utilizarmos provedores globais (infra/pagamentos). Adotamos salvaguardas contratuais e medidas
          adequadas de proteção.
        </p>

        <h2 id="dpa" className="scroll-mt-24">13. Anexo — DPA simplificado (quando a AB7DIGITAL atuar como Operadora)</h2>
        <ul>
          <li><strong>Objeto:</strong> tratamento de dados pessoais inseridos pelo Contratante para operar a Plataforma.</li>
          <li><strong>Instruções:</strong> a AB7DIGITAL tratará os dados conforme instruções do Contratante, estes documentos e obrigações legais.</li>
          <li><strong>Confidencialidade:</strong> acesso restrito por necessidade e dever de confidencialidade.</li>
          <li><strong>Suboperadores:</strong> poderão ser utilizados conforme item 7, observadas salvaguardas.</li>
          <li><strong>Segurança:</strong> medidas razoáveis e compatíveis com o risco.</li>
          <li><strong>Incidentes:</strong> cooperação e suporte razoáveis ao Contratante.</li>
          <li><strong>Término:</strong> retenção/exclusão conforme Termos (Cláusula 18) e obrigações legais.</li>
        </ul>

        <h2 id="atualizacoes" className="scroll-mt-24">14. Atualizações</h2>
        <p>Podemos atualizar esta Política. A versão vigente ficará publicada no site.</p>
      </div>
    </LegalLayout>
  );
}
