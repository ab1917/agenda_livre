import * as React from "react";
import { CreditCard } from "lucide-react";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { legalProse } from "@/components/legal/legal-classes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const updatedAt = "25/02/2026";

const toc = [
  { id: "identificacao", label: "1. Identificação" },
  { id: "cancelamento", label: "2. Cancelamento ≠ Reembolso" },
  { id: "como-cancelar", label: "3. Como cancelar" },
  { id: "efeito", label: "4. Efeito do cancelamento" },
  { id: "reembolso", label: "5. Reembolso e arrependimento" },
  { id: "inadimplencia", label: "6. Falhas de pagamento (D+5 / D+90)" },
];

export default function Refunds() {
  return (
    <LegalLayout
      title="Política de Cancelamento e Reembolso"
      subtitle="Regras de cancelamento, arrependimento (quando aplicável), reembolsos e inadimplência com bloqueio após 5 dias e migração para plano Free após 90 dias."
      updatedAt={updatedAt}
      items={toc}
    >
      <Alert>
        <CreditCard className="h-4 w-4" />
        <AlertTitle>Pagamentos via Stripe</AlertTitle>
        <AlertDescription>
          Reembolsos aprovados são processados no mesmo meio de pagamento, respeitando prazos operacionais do provedor.
        </AlertDescription>
      </Alert>

      <Separator className="my-6" />

      <div className={legalProse}>
        <h2 id="identificacao" className="scroll-mt-24">1. Identificação</h2>
        <p>AB7DIGITAL SOLUCOES DIGITAIS LTDA — CNPJ 65.354.836/0001-30. Contato: financeiro@ab7digital.com.br</p>

        <h2 id="cancelamento" className="scroll-mt-24">2. Cancelamento ≠ Reembolso</h2>
        <p>Cancelamento encerra renovações futuras, mas não gera reembolso automático de valores já pagos.</p>

        <h2 id="como-cancelar" className="scroll-mt-24">3. Como cancelar</h2>
        <ul>
          <li>Pelo painel do Você Agenda (quando disponível);</li>
          <li>Via portal de faturamento da Stripe (quando disponível);</li>
          <li>Por e-mail: financeiro@ab7digital.com.br</li>
        </ul>

        <h2 id="efeito" className="scroll-mt-24">4. Efeito do cancelamento</h2>
        <p>Salvo regra do checkout, acesso até o fim do ciclo pago e sem novas cobranças após o cancelamento efetivo.</p>

        <h2 id="reembolso" className="scroll-mt-24">5. Reembolso e arrependimento</h2>
        <ul>
          <li><strong>Arrependimento (B2C/online):</strong> quando aplicável, até 7 dias com devolução conforme legislação.</li>
          <li>Fora hipóteses obrigatórias/checkout, reembolsos (se concedidos) seguem análise do caso e custos transacionais inevitáveis.</li>
          <li>Reembolsos aprovados são processados via Stripe no mesmo meio de pagamento.</li>
        </ul>

        <h2 id="inadimplencia" className="scroll-mt-24">6. Falhas de pagamento, bloqueio e migração para Free</h2>
        <ul>
          <li>Falhas podem gerar tentativas automáticas e comunicações.</li>
          <li><strong>D+5:</strong> após 5 dias corridos de atraso, funcionalidades pagas podem ser bloqueadas até regularização.</li>
          <li><strong>D+90:</strong> após 90 dias corridos sem pagamento, assinatura pode ser convertida automaticamente para o Plano Free (quando disponível).</li>
          <li>Regularização pode permitir reativação do plano pago conforme disponibilidade e condições do checkout.</li>
        </ul>
      </div>
    </LegalLayout>
  );
}
