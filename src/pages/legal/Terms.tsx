import * as React from "react";
import { Shield, CreditCard, MessageSquareWarning } from "lucide-react";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { legalProse } from "@/components/legal/legal-classes";

const updatedAt = "25/02/2026";

const toc = [
  { id: "identificacao", label: "1. Identificação" },
  { id: "aceite", label: "2. Aceite" },
  { id: "definicoes", label: "3. Definições" },
  { id: "escopo", label: "4. Escopo" },
  { id: "cadastro", label: "5. Cadastro e segurança" },
  { id: "uso", label: "6. Regras de uso" },
  { id: "conteudo", label: "7. Conteúdo do Usuário" },
  { id: "aup", label: "8. Uso aceitável (WhatsApp)" },
  { id: "pagamentos", label: "9. Pagamentos (Stripe)" },
  { id: "inadimplencia", label: "10. Renovação e inadimplência" },
  { id: "cancelamento", label: "11. Cancelamento" },
  { id: "reembolso", label: "12. Reembolso e arrependimento" },
  { id: "chargeback", label: "13. Disputas/chargeback" },
  { id: "sla", label: "14. Disponibilidade e suporte" },
  { id: "pi", label: "15. Propriedade intelectual" },
  { id: "indenizacao", label: "16. Indenização" },
  { id: "limitacao", label: "17. Limitação de responsabilidade" },
  { id: "encerramento", label: "18. Suspensão/encerramento e dados" },
  { id: "forca-maior", label: "19. Força maior" },
  { id: "notificacoes", label: "20. Notificações" },
  { id: "cessao", label: "21. Cessão" },
  { id: "nulidade", label: "22. Nulidade parcial" },
  { id: "prevalencia", label: "23. Ordem de prevalência" },
  { id: "foro", label: "24. Lei aplicável e foro" },
];

export default function Terms() {
  return (
    <LegalLayout
      title="Termos de Uso"
      subtitle="Regras de uso do Você Agenda (SaaS de agendamento), incluindo pagamentos via Stripe, política de mensagens, cancelamento/arrependimento, limitações e inadimplência (bloqueio D+5 e migração Free D+90)."
      updatedAt={updatedAt}
      items={toc}
    >
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertTitle>Resumo</AlertTitle>
        <AlertDescription>
          Em relações de consumo (B2C), aplicam-se as normas cogentes do CDC quando cabíveis. Em B2B,
          valem as regras de alocação de risco previstas neste instrumento.
        </AlertDescription>
      </Alert>

      <Separator className="my-6" />

      <div className={legalProse}>
        <h2 id="identificacao" className="scroll-mt-24">1. Identificação da empresa responsável</h2>
        <p>
          A aplicação <strong>Você Agenda — Sistema de Agendamento Inteligente</strong> ("Plataforma") é divulgada,
          administrada e operada por <strong>AB7DIGITAL SOLUCOES DIGITAIS LTDA</strong>, CNPJ 65.354.836/0001-30.
          Contatos: suporte@ab7digital.com.br | financeiro@ab7digital.com.br | privacidade@ab7digital.com.br.
        </p>

        <h2 id="aceite" className="scroll-mt-24">2. Aceite e ciência prévia</h2>
        <p>
          Ao acessar, criar conta, contratar planos ou utilizar funcionalidades, você declara que teve acesso prévio e
          concorda com estes Termos, <a href="/privacy">Política de Privacidade</a>, <a href="/cookies">Política de Cookies</a> e
          condições exibidas no checkout. Cláusulas limitativas são apresentadas de forma clara e, quando aplicável, em destaque.
        </p>

        <h2 id="definicoes" className="scroll-mt-24">3. Definições</h2>
        <ul>
          <li><strong>Usuário:</strong> pessoa que utiliza a Plataforma.</li>
          <li><strong>Assinante/Contratante:</strong> quem contrata plano pago.</li>
          <li><strong>Administrador da conta:</strong> usuário com permissões para contratar/cancelar e configurar integrações.</li>
          <li><strong>Conteúdo do Usuário:</strong> dados inseridos (clientes, agenda, mensagens, arquivos etc.).</li>
          <li><strong>Serviços de Terceiros:</strong> WhatsApp/mensageria, e-mail, provedores de pagamento, integrações etc.</li>
          <li><strong>Mudança Material:</strong> alteração que reduza ou afete substancialmente o núcleo do serviço do plano.</li>
        </ul>

        <h2 id="escopo" className="scroll-mt-24">4. Escopo do serviço</h2>
        <p>
          O Você Agenda oferece recursos de agendamento e gestão profissional conforme o plano: agenda/disponibilidade,
          cadastro de clientes, relatórios, confirmações e lembretes automatizados (inclusive via WhatsApp quando habilitado),
          páginas de agendamento e recursos de cobrança/pagamento quando habilitados.
        </p>
        <p>
          Podemos evoluir e ajustar funcionalidades para melhoria contínua, estabilidade e segurança. Em caso de{" "}
          <strong>Mudança Material</strong>, comunicaremos com antecedência razoável e, quando aplicável, ofereceremos
          alternativa equivalente ou cancelamento para o ciclo futuro sem penalidade.
        </p>

        <h2 id="cadastro" className="scroll-mt-24">5. Cadastro, conta, representação e segurança</h2>
        <ul>
          <li>Você deve manter dados corretos e atualizados.</li>
          <li>Declara ser maior de 18 anos e capaz; se contratar em nome de PJ, declara poderes de representação.</li>
          <li>Responsável por credenciais e atividades na conta (inclusive de usuários convidados/administradores).</li>
          <li>Podemos aplicar medidas de segurança e prevenção a abusos.</li>
        </ul>

        <h2 id="uso" className="scroll-mt-24">6. Regras de uso e condutas proibidas</h2>
        <p>É proibido:</p>
        <ul>
          <li>uso ilegal/fraudulento/abusivo, assédio/discriminação, spam/phishing/golpes;</li>
          <li>invasão, exploração de vulnerabilidades, engenharia reversa, scraping não autorizado;</li>
          <li>malware, automações que degradem o serviço, violação de limites técnicos;</li>
          <li>envio de comunicações ilícitas ou sem base legal/consentimento quando exigido.</li>
        </ul>

        <h2 id="conteudo" className="scroll-mt-24">7. Conteúdo do Usuário</h2>
        <p><strong>Titularidade:</strong> o Conteúdo do Usuário pertence ao Usuário/Contratante.</p>
        <p>
          <strong>Licença limitada:</strong> você concede licença não exclusiva, limitada e durante a vigência para
          hospedar/processar/exibir o conteúdo apenas para operar a Plataforma, prestar suporte, manter segurança,
          prevenir fraudes e cumprir obrigações legais.
        </p>
        <p>
          <strong>Base legal:</strong> você declara possuir base legal e, quando necessário, consentimento/autorização
          para tratar dados e realizar comunicações.
        </p>

        <h2 id="aup" className="scroll-mt-24">8. Uso aceitável (WhatsApp) — AUP</h2>
        <Alert className="my-4">
          <MessageSquareWarning className="h-4 w-4" />
          <AlertTitle>Mensagens e opt-out</AlertTitle>
          <AlertDescription>
            Proibido spam. Quando aplicável, mantenha registro de consentimento e ofereça opt-out/descadastramento.
            O Usuário é o único responsável por conteúdo, destinatários e base legal. Violações podem causar suspensão
            imediata da integração/conta.
          </AlertDescription>
        </Alert>

        <h2 id="pagamentos" className="scroll-mt-24">9. Pagamentos e faturamento (Stripe)</h2>
        <Alert className="my-4">
          <CreditCard className="h-4 w-4" />
          <AlertTitle>Stripe</AlertTitle>
          <AlertDescription>
            Pagamentos são processados pela Stripe. A AB7DIGITAL não armazena dados completos de cartão (número, CVV)
            e pode armazenar metadados de cobrança para suporte e antifraude.
          </AlertDescription>
        </Alert>

        <h2 id="inadimplencia" className="scroll-mt-24">10. Planos, renovação e inadimplência</h2>
        <p>Planos, limites e valores constam no site e/ou checkout. Assinaturas são recorrentes até cancelamento.</p>
        <p>Falhas de pagamento podem gerar tentativas automáticas e comunicações. Se não regularizadas, pode haver restrição, suspensão e/ou cancelamento.</p>
        <p>
          <strong>Bloqueio (D+5):</strong> após <strong>5 dias corridos</strong> de atraso, a AB7DIGITAL poderá{" "}
          <strong>bloquear funcionalidades pagas</strong>, mantendo, quando aplicável, acesso mínimo para
          visualização/exportação até regularização.
        </p>
        <p>
          <strong>Migração para Free (D+90):</strong> após <strong>90 dias corridos</strong> sem pagamento, a assinatura
          poderá ser <strong>convertida automaticamente</strong> para o <strong>Plano Free</strong> (quando disponível),
          com limites do plano gratuito vigente.
        </p>

        <h2 id="cancelamento" className="scroll-mt-24">11. Cancelamento</h2>
        <p>
          Você pode cancelar pelo painel (quando disponível), por e-mail ao financeiro e/ou via portal de faturamento da Stripe.
          Salvo regra no checkout, o acesso permanece até o fim do ciclo pago.
        </p>

        <h2 id="reembolso" className="scroll-mt-24">12. Reembolso e arrependimento</h2>
        <ul>
          <li><strong>Cancelamento não é reembolso:</strong> interrompe cobranças futuras.</li>
          <li><strong>Arrependimento (B2C/online):</strong> quando aplicável, até 7 dias com devolução conforme legislação.</li>
          <li>Fora hipóteses obrigatórias/checkout, reembolsos (se concedidos) seguem análise do caso e custos transacionais inevitáveis.</li>
        </ul>
        <p>Veja a <a href="/refunds">Política de Cancelamento e Reembolso</a> completa.</p>

        <h2 id="chargeback" className="scroll-mt-24">13. Disputas, estornos e chargeback</h2>
        <p>
          Em disputa/chargeback, podemos solicitar evidências e logs, restringir funcionalidades e/ou suspender a conta
          para mitigação de risco. Regras seguem políticas da Stripe e do emissor.
        </p>

        <h2 id="sla" className="scroll-mt-24">14. Disponibilidade, manutenção e suporte</h2>
        <p>Manutenções podem ocorrer. O atendimento segue o <a href="/sla">SLA Resumido</a> publicado.</p>

        <h2 id="pi" className="scroll-mt-24">15. Propriedade intelectual</h2>
        <p>Plataforma, marca, layout e documentação pertencem à AB7DIGITAL (ou licenciadores). Vedada cópia/engenharia reversa/exploração indevida.</p>

        <h2 id="indenizacao" className="scroll-mt-24">16. Indenização</h2>
        <p>Você indeniza a AB7DIGITAL por uso indevido/violação/Conteúdo do Usuário/disputas com clientes, exceto dolo ou culpa grave da AB7DIGITAL.</p>

        <h2 id="limitacao" className="scroll-mt-24">17. Limitação de responsabilidade (destaque)</h2>
        <p><strong>Danos indiretos:</strong> na máxima extensão permitida, não respondemos por lucros cessantes e perdas indiretas/consequenciais.</p>
        <p><strong>Teto (B2B):</strong> responsabilidade agregada limitada ao maior entre (i) últimos 3 meses pagos ou (ii) R$ 200,00.</p>
        <p><strong>Exceções:</strong> nada exclui dolo/culpa grave ou limitações proibidas por lei. Em B2C, aplicam-se normas cogentes do CDC.</p>

        <h2 id="encerramento" className="scroll-mt-24">18. Suspensão, encerramento, exportação e retenção</h2>
        <ul>
          <li>Podemos suspender/encerrar por violação, fraude, risco de segurança, ordem legal ou inadimplência relevante.</li>
          <li>Quando possível, aviso e oportunidade de correção (exceto urgência).</li>
          <li><strong>Exportação:</strong> durante a vigência e, quando viável, após cancelamento.</li>
          <li><strong>Retenção:</strong> até 60 dias para exportação/regularização; depois exclusão/anonimização quando aplicável.</li>
          <li><strong>Conversão para Free:</strong> pode reduzir recursos e sujeitar dados aos limites do plano gratuito.</li>
        </ul>

        <h2 id="forca-maior" className="scroll-mt-24">19. Força maior</h2>
        <p>Eventos fora do controle razoável podem impedir o cumprimento sem responsabilidade.</p>

        <h2 id="notificacoes" className="scroll-mt-24">20. Notificações</h2>
        <p>Avisos podem ocorrer por e-mail cadastrado e/ou painel. Mantenha seus dados atualizados.</p>

        <h2 id="cessao" className="scroll-mt-24">21. Cessão</h2>
        <p>AB7DIGITAL pode ceder/transferir estes Termos mediante aviso. Usuário não cede sem autorização por escrito.</p>

        <h2 id="nulidade" className="scroll-mt-24">22. Nulidade parcial</h2>
        <p>Se alguma cláusula for inválida, as demais permanecem em vigor.</p>

        <h2 id="prevalencia" className="scroll-mt-24">23. Ordem de prevalência</h2>
        <p>Em conflito: (1) checkout; (2) Termos; (3) demais políticas.</p>

        <h2 id="foro" className="scroll-mt-24">24. Lei aplicável e foro</h2>
        <p>
          Legislação brasileira. <strong>B2B:</strong> foro Aracaju/SE.{" "}
          <strong>B2C:</strong> foro conforme regras obrigatórias do consumidor, quando aplicável.
        </p>
      </div>
    </LegalLayout>
  );
}
