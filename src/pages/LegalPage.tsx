import React, { useEffect } from 'react';
import { Shield, FileText, Cookie, Scale, CreditCard, Gauge } from 'lucide-react';
import InstitutionalLayout from '@/components/InstitutionalLayout';

interface LegalPageProps {
  type: 'terms' | 'privacy' | 'cookies' | 'lgpd' | 'refunds' | 'sla';
}

const LAST_UPDATE = '25/02/2026';
const COMPANY = 'AB7DIGITAL SOLUCOES DIGITAIS LTDA — CNPJ 65.354.836/0001-30';
const EMAIL_SUPORTE = 'suporte@ab7digital.com.br';
const EMAIL_FINANCEIRO = 'financeiro@ab7digital.com.br';
const EMAIL_PRIVACIDADE = 'privacidade@ab7digital.com.br';

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} className="text-blue-600 hover:underline">{children}</a>
);

const TermsContent = () => (
  <>
    <h3>1. Identificação da empresa responsável</h3>
    <p>A aplicação <strong>Você Agenda — Sistema de Agendamento Inteligente</strong> ("Plataforma") é operada por:</p>
    <p><strong>{COMPANY}</strong><br />
    Contato: <A href={`mailto:${EMAIL_SUPORTE}`}>{EMAIL_SUPORTE}</A> | <A href={`mailto:${EMAIL_FINANCEIRO}`}>{EMAIL_FINANCEIRO}</A> | <A href={`mailto:${EMAIL_PRIVACIDADE}`}>{EMAIL_PRIVACIDADE}</A></p>

    <h3>2. Aceite e ciência prévia</h3>
    <p>Ao acessar, criar conta, contratar planos ou utilizar qualquer funcionalidade, você declara que leu e concorda com: (i) estes Termos; (ii) a <A href="/privacy">Política de Privacidade</A>; (iii) a <A href="/cookies">Política de Cookies</A>; e (iv) eventuais condições exibidas no checkout.</p>
    <p>Cláusulas limitativas e de alocação de riscos (ex.: limitação de responsabilidade) são apresentadas de forma clara e, quando aplicável, em <strong>destaque</strong>.</p>

    <h3>3. Definições</h3>
    <ul>
      <li><strong>Usuário:</strong> pessoa que utiliza a Plataforma.</li>
      <li><strong>Assinante/Contratante:</strong> quem contrata plano pago.</li>
      <li><strong>Administrador da conta:</strong> usuário com permissões para convidar/remover usuários, contratar/cancelar plano e configurar integrações.</li>
      <li><strong>Conteúdo do Usuário:</strong> dados inseridos (clientes, agenda, serviços, mensagens, arquivos, etc.).</li>
      <li><strong>Serviços de Terceiros:</strong> WhatsApp/mensageria, e-mail, provedores de pagamento, integrações, hospedagem, etc.</li>
      <li><strong>Mudança Material:</strong> alteração que reduza ou afete substancialmente o núcleo do serviço do plano contratado.</li>
    </ul>

    <h3>4. Escopo do serviço</h3>
    <p>O Você Agenda oferece recursos de agendamento e gestão profissional, incluindo (conforme plano): agenda/disponibilidade, cadastro de clientes, relatórios, confirmações e lembretes automatizados (inclusive via WhatsApp quando habilitado), páginas de agendamento, e recursos de cobrança/pagamento quando habilitados.</p>
    <p>4.1. <strong>Mudanças Materiais / Descontinuação.</strong> Se houver Mudança Material no serviço do plano, a AB7DIGITAL comunicará com antecedência razoável, por e-mail e/ou painel e, quando aplicável, oferecerá (i) alternativa equivalente; ou (ii) possibilidade de cancelamento para o ciclo futuro sem penalidade.</p>

    <h3>5. Cadastro, conta e segurança</h3>
    <ul>
      <li>Você deve manter dados corretos e atualizados.</li>
      <li>Você declara ser maior de 18 anos e capaz, ou que possui autorização legal para uso. Se contratar em nome de pessoa jurídica, declara ter poderes para representar e vincular a empresa.</li>
      <li>Você é responsável por manter credenciais em sigilo e por toda atividade na conta.</li>
      <li>Podemos aplicar medidas de segurança e prevenção a abusos, inclusive para proteção de terceiros e da infraestrutura.</li>
    </ul>

    <h3>6. Regras de uso e condutas proibidas</h3>
    <p>É proibido:</p>
    <ul>
      <li>uso ilegal, fraudulento, abusivo, assédio, discriminação, spam, phishing, golpes;</li>
      <li>tentativa de invasão, exploração de vulnerabilidades, engenharia reversa, scraping não autorizado;</li>
      <li>introdução de malware, automações que degradem o serviço, violação de limites técnicos;</li>
      <li>uso para envio de comunicações ilícitas ou sem base legal/consentimento quando exigido.</li>
    </ul>

    <h3>7. Conteúdo do Usuário: titularidade, licença e responsabilidade</h3>
    <ul>
      <li><strong>Titularidade.</strong> O Conteúdo do Usuário pertence ao Usuário/Contratante.</li>
      <li><strong>Licença limitada.</strong> Você concede à AB7DIGITAL licença não exclusiva, intransferível, limitada e durante a vigência para hospedar, processar e exibir o Conteúdo do Usuário apenas para operar a Plataforma.</li>
      <li><strong>Responsabilidade.</strong> Você é responsável pelo Conteúdo do Usuário inserido, sua veracidade, legalidade e pelos direitos necessários.</li>
      <li><strong>Base legal e comunicações.</strong> Você declara possuir base legal e, quando necessário, autorização/consentimento para tratar dados de clientes/contatos e realizar comunicações via mensageria.</li>
    </ul>

    <h3>8. Política de uso aceitável para mensagens e WhatsApp</h3>
    <ul>
      <li>É proibido enviar mensagens não solicitadas (spam) ou conteúdo enganoso/abusivo/ilegal.</li>
      <li>Quando aplicável, você deve manter registro de consentimento e disponibilizar mecanismo de opt-out.</li>
      <li>O Usuário é o único responsável pelo conteúdo, destinatários e base legal das mensagens.</li>
      <li>Violações podem levar à suspensão imediata da integração e/ou da conta.</li>
    </ul>

    <h3>9. Pagamentos e faturamento (Stripe)</h3>
    <ul>
      <li>Pagamentos são processados pela <strong>Stripe</strong>. A AB7DIGITAL não armazena dados completos de cartão (número, CVV).</li>
      <li>Podemos armazenar identificadores de transação, status, datas, valores e metadados para liberar acesso, suporte e auditoria.</li>
      <li>Pagamentos podem exigir autenticação adicional (ex.: 3DS) e podem ser recusados por critérios do emissor ou antifraude.</li>
    </ul>

    <h3>10. Planos, renovação e inadimplência</h3>
    <ul>
      <li>Assinaturas são recorrentes (mensal/anual) com renovação automática até cancelamento.</li>
      <li>Falhas de pagamento podem gerar tentativas de nova cobrança e, se não regularizadas, restrição, suspensão e/ou cancelamento após comunicações razoáveis.</li>
    </ul>

    <h3>11. Cancelamento</h3>
    <ul>
      <li>Você pode cancelar a assinatura a qualquer momento pelo painel, por solicitação ao financeiro ou via portal da Stripe.</li>
      <li>Salvo regra diferente exibida no checkout, o acesso permanece ativo até o fim do ciclo já pago.</li>
      <li>Após cancelamento, aplica-se a política de exportação e retenção da Cláusula 18.</li>
    </ul>

    <h3>12. Reembolso e arrependimento</h3>
    <ul>
      <li><strong>Cancelamento não é reembolso.</strong> Cancelar interrompe cobranças futuras; reembolso depende de elegibilidade.</li>
      <li><strong>Direito de arrependimento (B2C / contratação online).</strong> Se você for consumidor e a contratação ocorrer online, poderá exercer o direito de arrependimento em até <strong>7 (sete) dias</strong>, com devolução dos valores pagos, nos termos da legislação aplicável.</li>
      <li>Fora das hipóteses legais obrigatórias, reembolsos serão analisados considerando o caso concreto, o ciclo contratado e custos transacionais do provedor de pagamento.</li>
      <li>Reembolsos aprovados serão processados via Stripe no mesmo meio de pagamento. Veja a <A href="/refunds">Política de Cancelamento e Reembolso</A>.</li>
    </ul>

    <h3>13. Disputas, estornos e chargeback</h3>
    <p>Em caso de disputa/estorno/chargeback, a AB7DIGITAL pode solicitar evidências, restringir temporariamente funcionalidades e/ou suspender a conta para mitigação de risco. Regras, prazos e taxas seguem políticas da Stripe e do emissor.</p>

    <h3>14. Disponibilidade, manutenção e suporte</h3>
    <p>Buscamos manter o serviço estável e seguro. O atendimento e prioridades seguem o <A href="/sla">SLA Resumido</A> publicado.</p>

    <h3>15. Propriedade intelectual</h3>
    <p>A Plataforma, código, layout, identidade visual, marca, documentação e componentes pertencem à AB7DIGITAL (ou licenciadores). É vedada cópia, engenharia reversa, exploração indevida, ou uso fora do escopo destes Termos.</p>

    <h3>16. Indenização</h3>
    <p>Você concorda em indenizar e manter a AB7DIGITAL isenta de reclamações decorrentes de: (i) uso indevido; (ii) violação destes Termos; (iii) violação de leis ou direitos de terceiros; (iv) Conteúdo do Usuário; (v) disputas com seus clientes finais; exceto quando comprovadamente decorrentes de dolo ou culpa grave da AB7DIGITAL.</p>

    <h3>17. LIMITAÇÃO DE RESPONSABILIDADE</h3>
    <p><strong>17.1. Danos indiretos.</strong> Na máxima extensão permitida pela lei, a AB7DIGITAL não responde por lucros cessantes, perdas indiretas, consequenciais, especiais ou punitivas.</p>
    <p><strong>17.2. Teto (B2B).</strong> Em relações estritamente empresariais (B2B), a responsabilidade total agregada da AB7DIGITAL, por evento, fica limitada ao maior entre: (i) valores pagos por você nos últimos 3 (três) meses; ou (ii) R$ 200,00.</p>
    <p><strong>17.3. Exceções.</strong> Nada neste contrato exclui responsabilidade por dolo ou culpa grave, nem limitações proibidas por lei. Em relações de consumo (B2C), aplicam-se as normas cogentes do CDC, quando cabíveis.</p>

    <h3>18. Suspensão, encerramento, exportação e retenção</h3>
    <ul>
      <li>Podemos suspender/encerrar contas em caso de violação, fraude, risco à segurança, ordem legal, ou inadimplência relevante.</li>
      <li>Sempre que possível, forneceremos aviso e oportunidade de correção, exceto em casos de urgência.</li>
      <li><strong>Exportação.</strong> O Usuário poderá solicitar/exportar seus dados disponíveis na Plataforma durante a vigência e, quando tecnicamente viável, após o cancelamento.</li>
      <li><strong>Retenção pós-cancelamento.</strong> Após o encerramento, a AB7DIGITAL poderá reter o Conteúdo do Usuário por até <strong>60 (sessenta) dias</strong> para permitir exportação/regularização, salvo obrigação legal, segurança ou disputa.</li>
    </ul>

    <h3>19. Força maior</h3>
    <p>Nenhuma parte será responsável por falhas decorrentes de eventos fora do controle razoável (ex.: indisponibilidade de provedores, falhas massivas, greves, atos governamentais, desastres).</p>

    <h3>20. Lei aplicável e foro</h3>
    <p>Aplica-se a legislação brasileira.<br />
    <strong>B2B:</strong> fica eleito o foro da comarca de Aracaju/SE.<br />
    <strong>B2C (consumidor):</strong> quando aplicável, prevalece o foro competente conforme regras obrigatórias do consumidor.</p>
  </>
);

const PrivacyContent = () => (
  <>
    <h3>1. Identificação do controlador e contato</h3>
    <p><strong>{COMPANY}</strong><br />
    Contato LGPD/Privacidade (Encarregado/DPO): <A href={`mailto:${EMAIL_PRIVACIDADE}`}>{EMAIL_PRIVACIDADE}</A></p>

    <h3>2. Papéis LGPD (Controladora x Operadora)</h3>
    <ul>
      <li>Em relação a dados de conta, faturamento, suporte, segurança e marketing próprio, a AB7DIGITAL atua como <strong>Controladora</strong>.</li>
      <li>Em relação a dados inseridos pelo assinante sobre seus clientes (agendamentos, contatos, mensagens e histórico), a AB7DIGITAL atua como <strong>Operadora</strong>, tratando esses dados em nome do assinante.</li>
    </ul>

    <h3>3. Titulares e categorias de dados pessoais</h3>
    <p><strong>Titulares:</strong> (i) usuários da conta; (ii) clientes/contatos do assinante; (iii) representantes/administradores da empresa contratante (B2B).</p>
    <p><strong>Dados tratados (exemplos):</strong></p>
    <ul>
      <li><strong>Conta e cadastro:</strong> nome, e-mail, telefone, empresa, perfis/permissões, credenciais (armazenadas de forma protegida).</li>
      <li><strong>Operacionais:</strong> serviços, agenda, agendamentos, dados de clientes, histórico, logs de ações.</li>
      <li><strong>Comunicações:</strong> registros de envios (metadados, status e logs).</li>
      <li><strong>Pagamentos (Stripe):</strong> status, identificadores de transação, datas, valores, eventos de pagamento.</li>
      <li><strong>Dados técnicos:</strong> IP, dispositivo, navegador, cookies, eventos de segurança, métricas.</li>
    </ul>

    <h3>4. Finalidades do tratamento</h3>
    <ul>
      <li>criar e gerenciar contas e assinaturas;</li>
      <li>executar agendamentos e automações;</li>
      <li>suportar atendimento e operação;</li>
      <li>segurança, prevenção a fraudes, auditoria e continuidade;</li>
      <li>cumprir obrigações legais/regulatórias;</li>
      <li>melhoria do produto e análises internas.</li>
    </ul>

    <h3>5. Bases legais (resumo)</h3>
    <ul>
      <li><strong>Execução de contrato:</strong> criação de conta, prestação do serviço e suporte.</li>
      <li><strong>Legítimo interesse:</strong> segurança, prevenção a fraudes, melhoria e métricas internas (com salvaguardas).</li>
      <li><strong>Consentimento:</strong> cookies não essenciais e comunicações de marketing quando exigido.</li>
      <li><strong>Obrigação legal/regulatória:</strong> retenções fiscais/contábeis e cooperação com autoridades.</li>
    </ul>

    <h3>6. Compartilhamento e terceiros</h3>
    <p>Podemos compartilhar dados com:</p>
    <ul>
      <li><strong>Stripe</strong> (pagamentos e antifraude);</li>
      <li>provedores de infraestrutura/hospedagem, banco de dados, monitoramento e logs;</li>
      <li>provedores de e-mail/mensageria e integrações ativadas pelo usuário;</li>
      <li>ferramentas de suporte (tickets/atendimento).</li>
    </ul>
    <p>Compartilhamos apenas o necessário para prestação do serviço e segurança. <strong>Não vendemos dados pessoais.</strong></p>

    <h3>7. Suboperadores e transparência</h3>
    <p>Podemos utilizar provedores de: (i) hospedagem/infra; (ii) banco de dados; (iii) observabilidade/monitoramento; (iv) e-mail/mensageria; (v) pagamentos/antifraude; (vi) suporte/tickets. Mediante solicitação (especialmente B2B), podemos informar lista atualizada de suboperadores relevantes.</p>

    <h3>8. Retenção e descarte</h3>
    <p>Reteremos dados pelo tempo necessário para prestação do serviço, cumprimento de obrigações legais e resolução de disputas/segurança. Após, podemos excluir ou anonimizar quando aplicável e tecnicamente viável.</p>

    <h3>9. Direitos do titular</h3>
    <p>Você pode solicitar: confirmação de tratamento, acesso, correção, anonimização/eliminação quando aplicável, portabilidade, informação sobre compartilhamento e revogação de consentimento.<br />
    Canal: <A href={`mailto:${EMAIL_PRIVACIDADE}`}>{EMAIL_PRIVACIDADE}</A><br />
    Podemos solicitar comprovação de identidade e responderemos dentro de prazos legais aplicáveis.</p>
    <p>Veja também a página <A href="/lgpd">LGPD — Seus Direitos</A>.</p>

    <h3>10. Segurança</h3>
    <p>Adotamos medidas técnicas e administrativas razoáveis (controle de acesso, logs, proteção de sessão, segregação por permissões). Nenhum sistema é 100% inviolável.</p>

    <h3>11. Incidentes de segurança</h3>
    <p>Em caso de incidente relevante, adotaremos medidas para mitigação, investigação e, quando aplicável, comunicação a titulares/autoridades e cooperação com o Contratante, nos termos da legislação.</p>

    <h3>12. Transferência internacional</h3>
    <p>Pode ocorrer ao utilizarmos provedores globais (infra/pagamentos). Adotamos salvaguardas contratuais e medidas adequadas de proteção.</p>

    <h3>13. Anexo — DPA simplificado (quando a AB7DIGITAL atuar como Operadora)</h3>
    <ul>
      <li><strong>Objeto:</strong> tratamento de dados pessoais inseridos pelo Contratante para operar a Plataforma.</li>
      <li><strong>Instruções:</strong> a AB7DIGITAL tratará os dados conforme instruções do Contratante, estes documentos e obrigações legais.</li>
      <li><strong>Confidencialidade:</strong> acesso restrito por necessidade e dever de confidencialidade.</li>
      <li><strong>Suboperadores:</strong> poderão ser utilizados conforme item 7, observadas salvaguardas.</li>
      <li><strong>Segurança:</strong> medidas razoáveis e compatíveis com o risco.</li>
      <li><strong>Incidentes:</strong> cooperação e suporte razoáveis ao Contratante.</li>
      <li><strong>Término:</strong> retenção/exclusão conforme Termos (Cláusula 18) e obrigações legais.</li>
    </ul>

    <h3>14. Atualizações</h3>
    <p>Podemos atualizar esta Política. A versão vigente ficará publicada no site.</p>
  </>
);

const CookiesContent = () => (
  <>
    <h3>1. O que são cookies</h3>
    <p>Cookies são pequenos arquivos que ajudam a autenticar sessões, lembrar preferências e medir desempenho.</p>

    <h3>2. Tipos de cookies que usamos</h3>
    <ul>
      <li><strong>Essenciais:</strong> login, sessão, segurança, prevenção a fraudes (não podem ser desativados sem afetar o funcionamento).</li>
      <li><strong>Funcionais:</strong> preferências e configurações.</li>
      <li><strong>Analíticos:</strong> métricas de uso e performance (quando habilitados).</li>
      <li><strong>Marketing:</strong> atribuição de campanhas (quando habilitado e, quando aplicável, mediante consentimento).</li>
    </ul>

    <h3>3. Gestão de cookies</h3>
    <p>Você pode gerenciar cookies no navegador. Quando houver banner/gerenciador, você poderá ajustar preferências para cookies não essenciais. A recusa de cookies não essenciais pode reduzir recursos de personalização e métricas, sem impedir o uso básico.</p>

    <h3>4. Cookies de terceiros</h3>
    <p>Podemos utilizar serviços de terceiros (ex.: CDN/WAF, monitoramento, analytics, suporte e e-mail). Esses provedores podem instalar cookies próprios conforme suas políticas.</p>

    <h3>5. Como desativar no navegador</h3>
    <p>Você pode bloquear ou apagar cookies nas configurações do navegador. Isso pode afetar funcionalidades como login e preferências.</p>

    <h3>6. Atualizações</h3>
    <p>Esta política pode ser atualizada. A versão vigente ficará publicada no site.</p>
  </>
);

const LgpdContent = () => (
  <>
    <p>A <strong>Lei Geral de Proteção de Dados (LGPD – Lei 13.709/2018)</strong> garante direitos sobre seus dados pessoais. No <strong>Você Agenda</strong>, você pode solicitar:</p>

    <h3>1. Confirmação e acesso</h3>
    <ul>
      <li>Confirmar se tratamos seus dados</li>
      <li>Acessar quais dados tratamos sobre você</li>
    </ul>

    <h3>2. Correção</h3>
    <ul>
      <li>Corrigir dados incompletos, inexatos ou desatualizados</li>
    </ul>

    <h3>3. Anonimização, bloqueio ou eliminação</h3>
    <ul>
      <li>Quando aplicável, solicitar anonimização, bloqueio ou exclusão de dados desnecessários/excessivos ou tratados em desconformidade.</li>
    </ul>

    <h3>4. Portabilidade</h3>
    <ul>
      <li>Solicitar portabilidade para outro fornecedor, observadas normas da ANPD e segredos comerciais.</li>
    </ul>

    <h3>5. Informação sobre compartilhamento</h3>
    <ul>
      <li>Solicitar informações sobre categorias de fornecedores/terceiros com os quais dados podem ser compartilhados (infra, e-mail, pagamentos, segurança, analytics).</li>
    </ul>

    <h3>6. Revogação do consentimento</h3>
    <ul>
      <li>Revogar consentimento quando ele for a base legal (ex.: cookies não essenciais), a qualquer momento.</li>
    </ul>

    <h3>7. Oposição</h3>
    <ul>
      <li>Opor-se a tratamentos baseados em legítimo interesse, quando cabível, mediante análise do caso.</li>
    </ul>

    <hr className="my-8" />

    <h3>Como solicitar</h3>
    <p>Envie sua solicitação para: <A href={`mailto:${EMAIL_PRIVACIDADE}`}>{EMAIL_PRIVACIDADE}</A><br />
    Assunto sugerido: <strong>"LGPD – Solicitação do Titular"</strong></p>
    <p>Inclua:</p>
    <ul>
      <li>Nome completo</li>
      <li>E-mail de cadastro</li>
      <li>Tipo de solicitação (acesso/correção/exclusão etc.)</li>
      <li>Detalhes que ajudem a localizar seu cadastro</li>
    </ul>
    <p>Podemos solicitar comprovação de identidade para sua segurança. Responderemos dentro de prazos razoáveis e/ou conforme exigências legais.</p>
  </>
);

const RefundsContent = () => (
  <>
    <p><strong>{COMPANY}</strong><br />
    Contato: <A href={`mailto:${EMAIL_FINANCEIRO}`}>{EMAIL_FINANCEIRO}</A></p>

    <h3>1. Cancelamento ≠ Reembolso</h3>
    <p>O <strong>cancelamento</strong> encerra a renovação futura da assinatura, mas <strong>não gera reembolso automático</strong> de valores já pagos.</p>

    <h3>2. Como cancelar</h3>
    <p>Você pode cancelar:</p>
    <ul>
      <li>pelo painel do Você Agenda (quando disponível);</li>
      <li>via portal de faturamento da <strong>Stripe</strong> (quando disponível);</li>
      <li>solicitando por e-mail: <A href={`mailto:${EMAIL_FINANCEIRO}`}>{EMAIL_FINANCEIRO}</A>.</li>
    </ul>

    <h3>3. Efeito do cancelamento</h3>
    <p>Salvo regra diferente exibida no checkout:</p>
    <ul>
      <li>o acesso permanece ativo até o fim do ciclo vigente já pago;</li>
      <li>não haverá novas cobranças após o cancelamento efetivo.</li>
    </ul>

    <h3>4. Reembolso e arrependimento</h3>
    <ul>
      <li><strong>Direito de arrependimento (B2C / contratação online).</strong> Se você for consumidor e contratar fora do estabelecimento (ex.: online), poderá desistir em até <strong>7 (sete) dias</strong>, com devolução dos valores pagos, conforme legislação aplicável.</li>
      <li>Fora das hipóteses legais obrigatórias e/ou condições específicas do checkout, reembolsos (se concedidos) serão analisados conforme o caso, ciclo contratado e custos transacionais inevitáveis do provedor de pagamento.</li>
      <li>Reembolsos aprovados são processados via <strong>Stripe</strong>, no mesmo meio de pagamento, respeitando prazos operacionais do provedor.</li>
    </ul>

    <h3>5. Falhas de pagamento e inadimplência</h3>
    <p>Falhas de pagamento podem gerar tentativas de nova cobrança e, se não regularizadas, restrição, suspensão e/ou cancelamento do acesso após comunicações razoáveis.</p>

    <h3>6. Disputas e chargeback</h3>
    <p>Em caso de disputa/estorno/chargeback, a AB7DIGITAL pode solicitar evidências e logs, restringir temporariamente funcionalidades e/ou suspender a conta para mitigação de risco. Regras, prazos e taxas seguem políticas da Stripe e do emissor.</p>
  </>
);

const SlaContent = () => (
  <>
    <h3>1. Objetivo</h3>
    <p>Este SLA resume parâmetros de disponibilidade e atendimento do Você Agenda.</p>

    <h3>2. Disponibilidade</h3>
    <p><strong>Disponibilidade alvo: 99,5% ao mês</strong>, exceto:</p>
    <ul>
      <li>manutenções programadas;</li>
      <li>falhas de terceiros fora do controle (nuvem, mensageria, Stripe, internet do usuário etc.);</li>
      <li>eventos de força maior;</li>
      <li>abuso, ataques ou eventos de segurança que exijam mitigação.</li>
    </ul>

    <h3>3. Manutenções</h3>
    <p>Manutenções programadas serão, quando possível, realizadas fora do horário comercial e comunicadas por painel/e-mail.</p>

    <h3>4. Horas úteis e canais</h3>
    <p><strong>Horas úteis:</strong> segunda a sexta (exceto feriados nacionais), das 09:00 às 18:00 (BRT).<br />
    Canal primário: <A href={`mailto:${EMAIL_SUPORTE}`}>{EMAIL_SUPORTE}</A></p>

    <h3>5. Severidades</h3>
    <ul>
      <li><strong>Crítica:</strong> sistema indisponível ou falha generalizada de acesso.</li>
      <li><strong>Alta:</strong> falha em função essencial com grande impacto.</li>
      <li><strong>Média:</strong> falha parcial/instabilidade localizada.</li>
      <li><strong>Baixa:</strong> dúvidas, ajustes, solicitações de melhoria.</li>
    </ul>

    <h3>6. Prazos de resposta (horas úteis)</h3>
    <ul>
      <li><strong>Start:</strong> até 1 dia útil</li>
      <li><strong>Pro:</strong> até 6 horas úteis</li>
      <li><strong>Business/Enterprise:</strong> até 2 horas úteis</li>
    </ul>

    <h3>7. Créditos de serviço</h3>
    <p>Se, em um mês, a disponibilidade ficar abaixo de:</p>
    <ul>
      <li><strong>99,5% e ≥ 98,0%:</strong> crédito de 10% do valor mensal do plano (ou extensão equivalente)</li>
      <li><strong>{'< 98,0%'}:</strong> crédito de 20% do valor mensal do plano (ou extensão equivalente)</li>
    </ul>
    <p><strong>Condições:</strong> (i) solicitação em até 30 dias após o mês afetado; (ii) aplicável apenas a assinaturas ativas e adimplentes; (iii) créditos não são conversíveis em dinheiro, salvo exigência legal; (iv) não se aplica às exceções do item 2.</p>
  </>
);

const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [type]);

  const getContent = () => {
    switch (type) {
      case 'terms':
        return {
          title: 'Termos de Uso',
          subtitle: `Última atualização: ${LAST_UPDATE}`,
          heroIcon: <FileText className="w-12 h-12 text-blue-600" />,
          content: <TermsContent />,
        };
      case 'privacy':
        return {
          title: 'Política de Privacidade',
          subtitle: `Última atualização: ${LAST_UPDATE}`,
          heroIcon: <Shield className="w-12 h-12 text-blue-600" />,
          content: <PrivacyContent />,
        };
      case 'cookies':
        return {
          title: 'Política de Cookies',
          subtitle: `Última atualização: ${LAST_UPDATE}`,
          heroIcon: <Cookie className="w-12 h-12 text-blue-600" />,
          content: <CookiesContent />,
        };
      case 'lgpd':
        return {
          title: 'LGPD — Seus Direitos',
          subtitle: `Última atualização: ${LAST_UPDATE}`,
          heroIcon: <Scale className="w-12 h-12 text-blue-600" />,
          content: <LgpdContent />,
        };
      case 'refunds':
        return {
          title: 'Política de Cancelamento e Reembolso',
          subtitle: `Última atualização: ${LAST_UPDATE}`,
          heroIcon: <CreditCard className="w-12 h-12 text-blue-600" />,
          content: <RefundsContent />,
        };
      case 'sla':
        return {
          title: 'SLA — Nível de Serviço',
          subtitle: `Última atualização: ${LAST_UPDATE}`,
          heroIcon: <Gauge className="w-12 h-12 text-blue-600" />,
          content: <SlaContent />,
        };
      default:
        return {
          title: 'Documento Legal',
          subtitle: '',
          heroIcon: <FileText className="w-12 h-12 text-gray-400" />,
          content: <p>Documento não encontrado.</p>,
        };
    }
  };

  const { title, subtitle, heroIcon, content } = getContent();

  return (
    <InstitutionalLayout title={title} subtitle={subtitle} heroIcon={heroIcon}>
      <div className="max-w-4xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-gray-100">
        <div className="prose prose-slate max-w-none prose-headings:text-gray-900 prose-p:text-gray-600 prose-a:text-blue-600 hover:prose-a:text-blue-700">
          {content}
        </div>
      </div>
    </InstitutionalLayout>
  );
};

export default LegalPage;
