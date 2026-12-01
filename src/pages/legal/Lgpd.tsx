import * as React from "react";
import { Scale } from "lucide-react";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { legalProse } from "@/components/legal/legal-classes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const updatedAt = "25/02/2026";

const toc = [
  { id: "confirmacao", label: "1. Confirmação e acesso" },
  { id: "correcao", label: "2. Correção" },
  { id: "eliminacao", label: "3. Anonimização/eliminação" },
  { id: "portabilidade", label: "4. Portabilidade" },
  { id: "compartilhamento", label: "5. Informação sobre compartilhamento" },
  { id: "consentimento", label: "6. Revogação do consentimento" },
  { id: "oposicao", label: "7. Oposição" },
  { id: "como-solicitar", label: "Como solicitar" },
];

export default function Lgpd() {
  return (
    <LegalLayout
      title="LGPD — Seus Direitos"
      subtitle="A Lei Geral de Proteção de Dados (Lei 13.709/2018) garante direitos sobre seus dados pessoais. Saiba como exercê-los no Você Agenda."
      updatedAt={updatedAt}
      items={toc}
    >
      <Alert>
        <Scale className="h-4 w-4" />
        <AlertTitle>Canal de privacidade</AlertTitle>
        <AlertDescription>
          Para exercer seus direitos, envie e-mail para{" "}
          <a href="mailto:privacidade@ab7digital.com.br" className="underline">privacidade@ab7digital.com.br</a>{" "}
          com assunto <strong>"LGPD – Solicitação do Titular"</strong>.
        </AlertDescription>
      </Alert>

      <Separator className="my-6" />

      <div className={legalProse}>
        <p>
          A <strong>Lei Geral de Proteção de Dados (LGPD – Lei 13.709/2018)</strong> garante direitos sobre seus dados
          pessoais. No <strong>Você Agenda</strong>, você pode solicitar:
        </p>

        <h2 id="confirmacao" className="scroll-mt-24">1. Confirmação e acesso</h2>
        <ul>
          <li>Confirmar se tratamos seus dados</li>
          <li>Acessar quais dados tratamos sobre você</li>
        </ul>

        <h2 id="correcao" className="scroll-mt-24">2. Correção</h2>
        <ul>
          <li>Corrigir dados incompletos, inexatos ou desatualizados</li>
        </ul>

        <h2 id="eliminacao" className="scroll-mt-24">3. Anonimização, bloqueio ou eliminação</h2>
        <ul>
          <li>Quando aplicável, solicitar anonimização, bloqueio ou exclusão de dados desnecessários/excessivos ou tratados em desconformidade.</li>
        </ul>

        <h2 id="portabilidade" className="scroll-mt-24">4. Portabilidade</h2>
        <ul>
          <li>Solicitar portabilidade para outro fornecedor, observadas normas da ANPD e segredos comerciais.</li>
        </ul>

        <h2 id="compartilhamento" className="scroll-mt-24">5. Informação sobre compartilhamento</h2>
        <ul>
          <li>Solicitar informações sobre categorias de fornecedores/terceiros com os quais dados podem ser compartilhados (infra, e-mail, pagamentos, segurança, analytics).</li>
        </ul>

        <h2 id="consentimento" className="scroll-mt-24">6. Revogação do consentimento</h2>
        <ul>
          <li>Revogar consentimento quando ele for a base legal (ex.: cookies não essenciais), a qualquer momento.</li>
        </ul>

        <h2 id="oposicao" className="scroll-mt-24">7. Oposição</h2>
        <ul>
          <li>Opor-se a tratamentos baseados em legítimo interesse, quando cabível, mediante análise do caso.</li>
        </ul>

        <Separator className="my-6" />

        <h2 id="como-solicitar" className="scroll-mt-24">Como solicitar</h2>
        <p>
          Envie sua solicitação para:{" "}
          <a href="mailto:privacidade@ab7digital.com.br">privacidade@ab7digital.com.br</a><br />
          Assunto sugerido: <strong>"LGPD – Solicitação do Titular"</strong>
        </p>
        <p>Inclua:</p>
        <ul>
          <li>Nome completo</li>
          <li>E-mail de cadastro</li>
          <li>Tipo de solicitação (acesso/correção/exclusão etc.)</li>
          <li>Detalhes que ajudem a localizar seu cadastro</li>
        </ul>
        <p>
          Podemos solicitar comprovação de identidade para sua segurança. Responderemos dentro de prazos razoáveis
          e/ou conforme exigências legais.
        </p>
      </div>
    </LegalLayout>
  );
}
