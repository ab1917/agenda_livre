import * as React from "react";
import { Gauge } from "lucide-react";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { legalProse } from "@/components/legal/legal-classes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const updatedAt = "25/02/2026";

const toc = [
  { id: "objetivo", label: "1. Objetivo" },
  { id: "disponibilidade", label: "2. Disponibilidade" },
  { id: "manutencoes", label: "3. Manutenções" },
  { id: "horas-uteis", label: "4. Horas úteis e canais" },
  { id: "severidades", label: "5. Severidades" },
  { id: "prazos", label: "6. Prazos de resposta" },
  { id: "creditos", label: "7. Créditos de serviço" },
];

export default function Sla() {
  return (
    <LegalLayout
      title="SLA — Nível de Serviço"
      subtitle="Parâmetros de disponibilidade, manutenção, suporte e créditos de serviço do Você Agenda."
      updatedAt={updatedAt}
      items={toc}
    >
      <Alert>
        <Gauge className="h-4 w-4" />
        <AlertTitle>Disponibilidade alvo: 99,5% ao mês</AlertTitle>
        <AlertDescription>
          Exceto manutenções programadas, falhas de terceiros, força maior e eventos de segurança que exijam mitigação.
        </AlertDescription>
      </Alert>

      <Separator className="my-6" />

      <div className={legalProse}>
        <h2 id="objetivo" className="scroll-mt-24">1. Objetivo</h2>
        <p>Este SLA resume parâmetros de disponibilidade e atendimento do Você Agenda.</p>

        <h2 id="disponibilidade" className="scroll-mt-24">2. Disponibilidade</h2>
        <p><strong>Disponibilidade alvo: 99,5% ao mês</strong>, exceto:</p>
        <ul>
          <li>manutenções programadas;</li>
          <li>falhas de terceiros fora do controle (nuvem, mensageria, Stripe, internet do usuário etc.);</li>
          <li>eventos de força maior;</li>
          <li>abuso, ataques ou eventos de segurança que exijam mitigação.</li>
        </ul>

        <h2 id="manutencoes" className="scroll-mt-24">3. Manutenções</h2>
        <p>
          Manutenções programadas serão, quando possível, realizadas fora do horário comercial e comunicadas por
          painel/e-mail.
        </p>

        <h2 id="horas-uteis" className="scroll-mt-24">4. Horas úteis e canais</h2>
        <p>
          <strong>Horas úteis:</strong> segunda a sexta (exceto feriados nacionais), das 09:00 às 18:00 (BRT).<br />
          Canal primário: <a href="mailto:suporte@ab7digital.com.br">suporte@ab7digital.com.br</a>
        </p>

        <h2 id="severidades" className="scroll-mt-24">5. Severidades</h2>
        <ul>
          <li><strong>Crítica:</strong> sistema indisponível ou falha generalizada de acesso.</li>
          <li><strong>Alta:</strong> falha em função essencial com grande impacto.</li>
          <li><strong>Média:</strong> falha parcial/instabilidade localizada.</li>
          <li><strong>Baixa:</strong> dúvidas, ajustes, solicitações de melhoria.</li>
        </ul>

        <h2 id="prazos" className="scroll-mt-24">6. Prazos de resposta (horas úteis)</h2>
        <ul>
          <li><strong>Start:</strong> até 1 dia útil</li>
          <li><strong>Pro:</strong> até 6 horas úteis</li>
          <li><strong>Business/Enterprise:</strong> até 2 horas úteis</li>
        </ul>

        <h2 id="creditos" className="scroll-mt-24">7. Créditos de serviço</h2>
        <p>Se, em um mês, a disponibilidade ficar abaixo de:</p>
        <ul>
          <li><strong>99,5% e ≥ 98,0%:</strong> crédito de 10% do valor mensal do plano (ou extensão equivalente)</li>
          <li><strong>{'< 98,0%'}:</strong> crédito de 20% do valor mensal do plano (ou extensão equivalente)</li>
        </ul>
        <p><strong>Condições:</strong></p>
        <ul>
          <li>solicitação em até 30 dias após o mês afetado;</li>
          <li>aplicável apenas a assinaturas ativas e adimplentes;</li>
          <li>créditos não são conversíveis em dinheiro, salvo exigência legal;</li>
          <li>não se aplica às exceções do item 2.</li>
        </ul>
      </div>
    </LegalLayout>
  );
}
