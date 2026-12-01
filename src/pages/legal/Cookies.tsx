import * as React from "react";
import { Cookie } from "lucide-react";
import { LegalLayout } from "@/components/legal/LegalLayout";
import { legalProse } from "@/components/legal/legal-classes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const updatedAt = "25/02/2026";

const toc = [
  { id: "o-que-sao", label: "1. O que são cookies" },
  { id: "tipos", label: "2. Tipos de cookies" },
  { id: "gestao", label: "3. Gestão de cookies" },
  { id: "terceiros", label: "4. Cookies de terceiros" },
  { id: "desativar", label: "5. Como desativar no navegador" },
  { id: "atualizacoes", label: "6. Atualizações" },
];

export default function Cookies() {
  return (
    <LegalLayout
      title="Política de Cookies"
      subtitle="Como o Você Agenda utiliza cookies e tecnologias similares para autenticação, preferências e métricas."
      updatedAt={updatedAt}
      items={toc}
    >
      <Alert>
        <Cookie className="h-4 w-4" />
        <AlertTitle>Cookies essenciais</AlertTitle>
        <AlertDescription>
          Cookies essenciais (login, sessão, segurança) são necessários para o funcionamento da plataforma e não podem
          ser desativados sem afetar o uso básico.
        </AlertDescription>
      </Alert>

      <Separator className="my-6" />

      <div className={legalProse}>
        <h2 id="o-que-sao" className="scroll-mt-24">1. O que são cookies</h2>
        <p>Cookies são pequenos arquivos que ajudam a autenticar sessões, lembrar preferências e medir desempenho.</p>

        <h2 id="tipos" className="scroll-mt-24">2. Tipos de cookies que usamos</h2>
        <ul>
          <li><strong>Essenciais:</strong> login, sessão, segurança, prevenção a fraudes (não podem ser desativados sem afetar o funcionamento).</li>
          <li><strong>Funcionais:</strong> preferências e configurações do usuário.</li>
          <li><strong>Analíticos:</strong> métricas de uso e performance (quando habilitados).</li>
          <li><strong>Marketing:</strong> atribuição de campanhas (quando habilitado e, quando aplicável, mediante consentimento).</li>
        </ul>

        <h2 id="gestao" className="scroll-mt-24">3. Gestão de cookies</h2>
        <p>
          Você pode gerenciar cookies no navegador. Quando houver banner/gerenciador, você poderá ajustar preferências
          para cookies não essenciais. A recusa de cookies não essenciais pode reduzir recursos de personalização e
          métricas, sem impedir o uso básico.
        </p>

        <h2 id="terceiros" className="scroll-mt-24">4. Cookies de terceiros</h2>
        <p>
          Podemos utilizar serviços de terceiros (ex.: CDN/WAF, monitoramento, analytics, suporte e e-mail). Esses
          provedores podem instalar cookies próprios conforme suas políticas.
        </p>

        <h2 id="desativar" className="scroll-mt-24">5. Como desativar no navegador</h2>
        <p>
          Você pode bloquear ou apagar cookies nas configurações do navegador. Isso pode afetar funcionalidades como
          login e preferências salvas.
        </p>

        <h2 id="atualizacoes" className="scroll-mt-24">6. Atualizações</h2>
        <p>Esta política pode ser atualizada. A versão vigente ficará publicada no site.</p>
      </div>
    </LegalLayout>
  );
}
