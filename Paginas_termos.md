Perfeito — então vamos **converter as páginas legais para o mesmo padrão da landing**: **Tailwind + shadcn/ui + Lucide + React Router**, com:

* **Header “legal”** com breadcrumbs/voltar (useNavigate)
* **Layout em container** igual landing (`max-w-6xl`, spacing, typografia)
* **Sumário** em **Sheet** no mobile e **sticky card** no desktop
* **Cards shadcn** (`Card`, `Separator`, `Badge`)
* **Anchors** com `scroll-mt-24`
* **“Callouts”** (alert boxes) com estilo shadcn
* **Conteúdo revisado** (inclui **bloqueio D+5** e **migração Free D+90**)

Abaixo vai um pacote pronto (arquivos).

---

## 1) Tailwind “legal typography” (opcional, mas deixa igual landing)

Crie um utilitário de classe (ou use `prose` se você já tiver typography plugin). Se não tiver plugin, use isso:

```tsx
// src/components/legal/legal-classes.ts
export const legalProse =
  "text-sm leading-7 text-muted-foreground " +
  " [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:mt-8 [&_h2]:mb-3 " +
  " [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-6 [&_h3]:mb-2 " +
  " [&_p]:my-3 " +
  " [&_ul]:my-3 [&_ul]:ml-5 [&_ul]:list-disc " +
  " [&_li]:my-1 " +
  " [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline";
```

---

## 2) Componentes base (Layout + TOC + Sheet)

> Usa `Sheet`, `SheetContent`, `SheetTrigger` (shadcn/ui) como você já citou.

### `TableOfContents.tsx`

```tsx
// src/components/legal/TableOfContents.tsx
import * as React from "react";
import { cn } from "@/lib/utils";

export type TocItem = { id: string; label: string };

export function TableOfContents({
  items,
  className,
  onNavigate,
}: {
  items: TocItem[];
  className?: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className={cn("space-y-1", className)}>
      {items.map((it) => (
        <a
          key={it.id}
          href={`#${it.id}`}
          onClick={() => onNavigate?.()}
          className={cn(
            "block rounded-md px-3 py-2 text-sm",
            "text-muted-foreground hover:text-foreground",
            "hover:bg-muted/60 transition"
          )}
        >
          {it.label}
        </a>
      ))}
    </nav>
  );
}
```

### `LegalLayout.tsx`

```tsx
// src/components/legal/LegalLayout.tsx
import * as React from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronLeft, Menu } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { TableOfContents, TocItem } from "./TableOfContents";

type Props = {
  title: string;
  subtitle: string;
  updatedAt: string;
  items: TocItem[];
  children: React.ReactNode;
};

export function LegalLayout({ title, subtitle, updatedAt, items, children }: Props) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-2"
                  onClick={() => navigate(-1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Voltar
                </Button>

                <Badge variant="secondary">Você Agenda</Badge>
                <Badge variant="outline" className="gap-2">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Atualizado em {updatedAt}
                </Badge>
              </div>

              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {title}
              </h1>
              <p className="max-w-3xl text-sm text-muted-foreground">{subtitle}</p>
            </div>

            {/* Mobile TOC */}
            <div className="sm:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Abrir sumário">
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[320px]">
                  <div className="space-y-3">
                    <div className="text-sm font-semibold">Sumário</div>
                    <Separator />
                    <TableOfContents items={items} onNavigate={() => {}} />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span>Contato:</span>
            <a className="hover:underline" href="mailto:suporte@ab7digital.com.br">
              suporte@ab7digital.com.br
            </a>
            <span>•</span>
            <a className="hover:underline" href="mailto:financeiro@ab7digital.com.br">
              financeiro@ab7digital.com.br
            </a>
            <span>•</span>
            <a className="hover:underline" href="mailto:privacidade@ab7digital.com.br">
              privacidade@ab7digital.com.br
            </a>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-6 sm:grid-cols-[260px_1fr]">
          {/* Desktop TOC */}
          <div className="hidden sm:block">
            <Card className="sticky top-6 p-3">
              <div className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sumário
              </div>
              <Separator className="mb-2" />
              <TableOfContents items={items} />
            </Card>
          </div>

          <Card className={cn("p-5 sm:p-6")}>{children}</Card>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Observação: condições específicas exibidas no checkout podem prevalecer quando aplicável.
        </p>
      </div>
    </div>
  );
}
```

---

## 3) Páginas (React Router): `/terms`, `/privacy`, `/cookies`, `/refunds`, `/sla`

### A) `/terms` (com D+5 e D+90)

```tsx
// src/pages/legal/Terms.tsx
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
          A aplicação <strong>Você Agenda — Sistema de Agendamento Inteligente</strong> (“Plataforma”)
          é divulgada, administrada e operada por <strong>AB7DIGITAL SOLUCOES DIGITAIS LTDA</strong>,
          CNPJ 65.354.836/0001-30. Contatos: suporte@ab7digital.com.br | financeiro@ab7digital.com.br | privacidade@ab7digital.com.br.
        </p>

        <h2 id="aceite" className="scroll-mt-24">2. Aceite e ciência prévia</h2>
        <p>
          Ao acessar, criar conta, contratar planos ou utilizar funcionalidades, você declara que teve acesso prévio e concorda com estes Termos,
          Política de Privacidade, Política de Cookies e condições exibidas no checkout. Cláusulas limitativas são apresentadas de forma clara e,
          quando aplicável, em destaque.
        </p>

        <h2 id="definicoes" className="scroll-mt-24">3. Definições</h2>
        <ul>
          <li><strong>Usuário</strong>: pessoa que utiliza a Plataforma.</li>
          <li><strong>Assinante/Contratante</strong>: quem contrata plano pago.</li>
          <li><strong>Administrador da conta</strong>: usuário com permissões para contratar/cancelar e configurar integrações.</li>
          <li><strong>Conteúdo do Usuário</strong>: dados inseridos (clientes, agenda, mensagens, arquivos etc.).</li>
          <li><strong>Serviços de Terceiros</strong>: WhatsApp/mensageria, e-mail, provedores de pagamento, integrações etc.</li>
          <li><strong>Mudança Material</strong>: alteração que reduza ou afete substancialmente o núcleo do serviço do plano.</li>
        </ul>

        <h2 id="escopo" className="scroll-mt-24">4. Escopo do serviço</h2>
        <p>
          O Você Agenda oferece recursos de agendamento e gestão profissional conforme o plano: agenda/disponibilidade, cadastro de clientes,
          relatórios, confirmações e lembretes automatizados (inclusive via WhatsApp quando habilitado), páginas de agendamento e recursos de
          cobrança/pagamento quando habilitados.
        </p>
        <p>
          Podemos evoluir e ajustar funcionalidades para melhoria contínua, estabilidade e segurança. Em caso de <strong>Mudança Material</strong>,
          comunicaremos com antecedência razoável e, quando aplicável, ofereceremos alternativa equivalente ou cancelamento para o ciclo futuro sem penalidade.
        </p>

        <h2 id="cadastro" className="scroll-mt-24">5. Cadastro, conta, representação e segurança</h2>
        <ul>
          <li>Você deve manter dados corretos e atualizados.</li>
          <li>Declara ser maior de 18 anos e capaz; se contratar em nome de PJ, declara poderes de representação.</li>
          <li>Responsável por credenciais e atividades na conta (inclusive de usuários convidados/administradores).</li>
          <li>Podemos aplicar medidas de segurança e prevenção a abusos.</li>
        </ul>

        <h2 id="uso" className="scroll-mt-24">6. Regras de uso e condutas proibidas</h2>
        <ul>
          <li>uso ilegal/fraudulento/abusivo, assédio/discriminação, spam/phishing/golpes;</li>
          <li>invasão, exploração de vulnerabilidades, engenharia reversa, scraping não autorizado;</li>
          <li>malware, automações que degradem o serviço, violação de limites técnicos;</li>
          <li>envio de comunicações ilícitas ou sem base legal/consentimento quando exigido.</li>
        </ul>

        <h2 id="conteudo" className="scroll-mt-24">7. Conteúdo do Usuário</h2>
        <p><strong>Titularidade:</strong> o Conteúdo do Usuário pertence ao Usuário/Contratante (ou a quem legalmente detenha direitos).</p>
        <p>
          <strong>Licença limitada:</strong> você concede licença não exclusiva, limitada e durante a vigência para hospedar/processar/exibir o conteúdo
          apenas para operar a Plataforma, prestar suporte, manter segurança, prevenir fraudes e cumprir obrigações legais.
        </p>
        <p>
          <strong>Base legal:</strong> você declara possuir base legal e, quando necessário, consentimento/autorização para tratar dados e realizar comunicações.
        </p>

        <h2 id="aup" className="scroll-mt-24">8. Uso aceitável (WhatsApp) — AUP</h2>
        <Alert>
          <MessageSquareWarning className="h-4 w-4" />
          <AlertTitle>Mensagens e opt-out</AlertTitle>
          <AlertDescription>
            Proibido spam. Quando aplicável, mantenha registro de consentimento e ofereça opt-out/descadastramento. O Usuário é o único responsável por conteúdo,
            destinatários e base legal. Violações podem causar suspensão imediata da integração/conta.
          </AlertDescription>
        </Alert>

        <h2 id="pagamentos" className="scroll-mt-24">9. Pagamentos e faturamento (Stripe)</h2>
        <Alert>
          <CreditCard className="h-4 w-4" />
          <AlertTitle>Stripe</AlertTitle>
          <AlertDescription>
            Pagamentos são processados pela Stripe. A AB7DIGITAL não armazena dados completos de cartão (número, CVV) e pode armazenar metadados de cobrança para suporte e antifraude.
          </AlertDescription>
        </Alert>

        <h2 id="inadimplencia" className="scroll-mt-24">10. Planos, renovação e inadimplência</h2>
        <p>Planos, limites e valores constam no site e/ou checkout. Assinaturas são recorrentes até cancelamento.</p>
        <p>
          Falhas de pagamento podem gerar tentativas automáticas e comunicações. Se não regularizadas, pode haver restrição, suspensão e/ou cancelamento.
        </p>
        <p>
          <strong>Bloqueio (D+5):</strong> após <strong>5 dias corridos</strong> de atraso, a AB7DIGITAL poderá <strong>bloquear funcionalidades pagas</strong>,
          mantendo, quando aplicável, acesso mínimo para visualização/exportação até regularização.
        </p>
        <p>
          <strong>Migração para Free (D+90):</strong> após <strong>90 dias corridos</strong> sem pagamento, a assinatura poderá ser <strong>convertida automaticamente</strong>
          para o <strong>Plano Free</strong> (quando disponível), com limites do plano gratuito vigente.
        </p>

        <h2 id="cancelamento" className="scroll-mt-24">11. Cancelamento</h2>
        <p>
          Você pode cancelar pelo painel (quando disponível), por e-mail ao financeiro e/ou via portal de faturamento da Stripe.
          Salvo regra no checkout, o acesso permanece até o fim do ciclo pago.
        </p>

        <h2 id="reembolso" className="scroll-mt-24">12. Reembolso e arrependimento</h2>
        <ul>
          <li><strong>Cancelamento não é reembolso</strong>: interrompe cobranças futuras.</li>
          <li><strong>Arrependimento (B2C/online)</strong>: quando aplicável, até 7 dias com devolução conforme legislação.</li>
          <li>Fora hipóteses obrigatórias/checkout, reembolsos (se concedidos) seguem análise do caso e custos transacionais inevitáveis.</li>
        </ul>

        <h2 id="chargeback" className="scroll-mt-24">13. Disputas, estornos e chargeback</h2>
        <p>
          Em disputa/chargeback, podemos solicitar evidências e logs, restringir funcionalidades e/ou suspender a conta para mitigação de risco.
          Regras seguem políticas da Stripe e do emissor.
        </p>

        <h2 id="sla" className="scroll-mt-24">14. Disponibilidade, manutenção e suporte</h2>
        <p>Manutenções podem ocorrer. O atendimento segue o SLA Resumido publicado.</p>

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
        <p>Legislação brasileira. B2B: foro Aracaju/SE. B2C: foro conforme regras obrigatórias do consumidor, quando aplicável.</p>
      </div>
    </LegalLayout>
  );
}
```

> **Observação:** acima eu deixei o conteúdo enxuto/legível. Se você quiser **100% textual** (cada subitem numerado como no documento jurídico), eu te mando a versão “full legal” — só fica mais longa.

---

### B) `/refunds`

```tsx
// src/pages/legal/Refunds.tsx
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
```

---

### C) `/privacy`, `/cookies`, `/sla`

Para não lotar demais a resposta, você pode **reaproveitar** as versões que eu já te passei (conteúdo igual), trocando o wrapper para `LegalLayout` e aplicando `legalProse`. Se você quiser, eu mando aqui também os 3 arquivos completos no mesmo formato (só avisar).

---

## 4) Rotas (React Router DOM)

```tsx
// src/routes/legalRoutes.tsx
import Terms from "@/pages/legal/Terms";
import Refunds from "@/pages/legal/Refunds";
import Privacy from "@/pages/legal/Privacy";
import Cookies from "@/pages/legal/Cookies";
import SLA from "@/pages/legal/SLA";

export const legalRoutes = [
  { path: "/terms", element: <Terms /> },
  { path: "/refunds", element: <Refunds /> },
  { path: "/privacy", element: <Privacy /> },
  { path: "/cookies", element: <Cookies /> },
  { path: "/sla", element: <SLA /> },
];
```

---

## 5) Para ficar “idêntico” ao tema da landing

Me manda **um trecho do seu `globals.css`** (ou seu `tailwind.config` + `theme.extend.colors`) e eu:

* ajusto `LegalLayout` para usar exatamente as mesmas cores/gradientes da landing,
* aplico o mesmo padrão de headings e espaçamentos,
* e deixo o TOC com a mesma “card vibe” do restante do site.

Se preferir agora, eu também já te entrego **os 3 arquivos completos** (`Privacy.tsx`, `Cookies.tsx`, `SLA.tsx`) no padrão acima.
