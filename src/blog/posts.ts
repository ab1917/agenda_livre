export type BlogCategory = "Dicas" | "Marketing" | "Finanças";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  dateLabel: string;
  readingTime: string;
  cover: { src: string; alt: string };
  content: string;
};

const img = {
  noshow: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=1200",
  whatsapp: "https://images.unsplash.com/photo-1551434678-e076c223a692?w=1200",
  finance: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=1200",
  instagram: "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=1200",
  products: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1200",
  pricing: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=1200",
  google: "https://images.unsplash.com/photo-1573804633927-bfcbcd909acd?w=1200",
  fidelidade: "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=1200",
  agenda: "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200",
  // Imagens adicionais para o corpo do texto
  calendar: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=800",
  phone: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800",
  money: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=800",
  social: "https://images.unsplash.com/photo-1432888622747-4eb9a8f2c293?w=800",
  store: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800",
  planning: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800",
  search: "https://images.unsplash.com/photo-1571677208715-0b8f8d6e8f8e?w=800",
  handshake: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800",
  notebook: "https://images.unsplash.com/photo-1517842645767-c639042777db?w=800",
};

export const blogPosts: BlogPost[] = [
  {
    slug: "como-reduzir-faltas-em-agendamentos",
    title: "Como reduzir faltas em agendamentos",
    excerpt: "Descubra 5 estratégias comprovadas para garantir que seus clientes compareçam.",
    category: "Dicas",
    dateLabel: "08 Fev, 2026",
    readingTime: "6 min",
    cover: { src: img.noshow, alt: "Agenda e compromisso marcado" },
    content: `# Como reduzir faltas em agendamentos: 5 estratégias que funcionam de verdade

Faltas (no-show) são um dos maiores "ralos" de dinheiro para quem atende por horário: você perde tempo, receita e ainda bagunça a agenda. A boa notícia é que dá para reduzir drasticamente com processos simples e consistentes.

![Confirmação de agendamento](${img.calendar})

## 1) Confirmação automática em dois momentos (D-1 e H-2)

Muita falta acontece por esquecimento. Configure dois pontos:

- No dia anterior (D-1): confirmação de presença
- 2 horas antes (H-2): lembrete rápido + localização + instrução

**Modelo D-1:** "Olá, {nome}! Confirmando seu horário amanhã às {hora}. Posso manter confirmado? ✅"

**Modelo H-2:** "Lembrete: seu agendamento é às {hora}. Endereço: {endereco}. Qualquer imprevisto, me avise por aqui 🙌"

Dica: ofereça resposta fácil ("Confirmo ✅ / Preciso remarcar 🔁"). Quanto mais fácil responder, mais confirmação você recebe.

## 2) Deixe regras claras no momento do agendamento

Cliente odeia surpresa. Mostre as regras antes de confirmar:

- tolerância de atraso (ex.: 10 min)
- remarcação (ex.: até 6h antes)
- cancelamento
- sinal (quando aplicável)

**Texto curto:** "Para organizar a agenda: remarcações até 6h antes. Atrasos acima de 10 min podem exigir reagendamento."

![Organização e planejamento](${img.planning})

## 3) Peça um microcompromisso (um clique)

Quanto mais fácil confirmar, maior o comprometimento:

- "Me mande OK para confirmar"
- "Responda 1 para confirmar"
- Link de confirmação

Isso reduz faltas sem precisar ser rígido e sem afastar cliente.

## 4) Use lista de espera (e preencha buracos)

Mesmo com boas práticas, algumas faltas vão acontecer. O que muda seu financeiro é ter um plano:

- lista de espera por serviço
- mensagem pronta quando abre vaga

**Exemplo:** "Abriu uma vaga hoje às {hora}. Quer aproveitar?"

## 5) Identifique padrões e ataque a causa

Após 2–4 semanas, revise:

- qual serviço tem mais falta?
- qual dia/horário?
- novos clientes faltam mais que recorrentes?

**Ações rápidas:**

- novos clientes: reforçar confirmação + instruções
- horários "de risco": pedir sinal ou confirmar mais cedo
- serviço longo: preparar cliente ("chegue 10 min antes", etc.)

## Checklist para aplicar hoje

- Mensagem D-1 e H-2
- Política visível antes de confirmar
- CTA simples de confirmação
- Lista de espera ativa
- Revisão quinzenal de padrões

---

✅ Crie seu link público de agendamento e ative confirmações automáticas para reduzir no-show.`,
  },

  {
    slug: "whatsapp-business-o-guia-definitivo",
    title: "WhatsApp Business: O guia definitivo",
    excerpt: "Tudo o que você precisa saber para transformar seu WhatsApp em uma máquina de vendas.",
    category: "Marketing",
    dateLabel: "05 Fev, 2026",
    readingTime: "7 min",
    cover: { src: img.whatsapp, alt: "Atendimento no WhatsApp com smartphone" },
    content: `# WhatsApp Business: o guia definitivo para vender e lotar agenda

O WhatsApp é o "balcão" mais importante do Brasil. Só que muita gente usa do jeito errado: conversa demais, responde tarde e perde cliente. Com WhatsApp Business + processo, você transforma atendimento em agendamentos confirmados.

![WhatsApp Business no smartphone](${img.phone})

## 1) Ajuste seu perfil para gerar confiança

No WhatsApp Business:

- foto profissional (ou logo)
- nome consistente com Instagram/Google
- endereço/área de atendimento
- horário de funcionamento
- link público de agendamento

**Bio curta que funciona:** "Agende em 30s ✅ | Confirmação automática | Atendimento rápido"

## 2) Catálogo como "cardápio de serviços"

O catálogo reduz perguntas repetidas. Para cada serviço:

- nome
- preço (ou "a partir de")
- duração
- preparo (se houver)
- link (quando fizer sentido)

![Catálogo de serviços](${img.store})

## 3) Mensagens automáticas sem parecer robô

Configure saudação, ausência e respostas rápidas.

**Saudação:** "Oi! 👋 Para agilizar: me diga 1) serviço 2) dia preferido 3) bairro. Se quiser, agende direto: {link}"

**Ausência:** "Recebi sua mensagem 🙌 Amanhã às 8h eu te respondo. Se preferir, agende direto: {link}"

## 4) Etiquetas: seu mini-CRM dentro do WhatsApp

Sugestões:

- Novo lead
- Pediu preço
- Aguardando confirmação
- Agendado
- Pós-atendimento
- Reativação

Todo dia, "zere" as conversas pendentes com etiquetas.

## 5) Fluxo simples que vende (script pronto)

1 pergunta → 2 opções → link → confirmação

**Script:** "Perfeito! Tenho {dia} às {hora1} ou {dia2} às {hora2}. Qual prefere? ✅ Para garantir, finalize aqui: {link}"

## 6) Pós-atendimento que traz o cliente de volta

**Mensagem:** "Obrigado, {nome}! 🙌 Se puder, deixa uma avaliação? {link_avaliacao} Quer que eu programe um retorno para {x} semanas?"

---

✅ Crie seu link público de agendamento e pare de perder cliente por demora no WhatsApp.`,
  },

  {
    slug: "gestao-financeira-para-autonomos",
    title: "Gestão financeira para autônomos",
    excerpt: "Aprenda a separar suas finanças pessoais das empresariais de forma simples.",
    category: "Finanças",
    dateLabel: "01 Fev, 2026",
    readingTime: "6 min",
    cover: { src: img.finance, alt: "Planejamento financeiro e orçamento" },
    content: `# Gestão financeira para autônomos: o básico bem feito que dá lucro

Se você não controla entradas/saídas, você trabalha muito e sente que "não sobra nada". A solução não é planilha complexa: é rotina e separação.

![Planejamento financeiro](${img.money})

## 1) Separe finanças pessoais do trabalho

Regra de ouro:

- uma conta (ou carteira) do negócio
- outra pessoal

Se não der para duas contas, use dois "bolsos": Caixa do negócio e Caixa pessoal.

## 2) Defina pró-labore (um "salário")

Escolha um valor base e datas fixas para se pagar (ex.: dia 5 e 20). Isso evita "puxar do caixa" sem perceber.

## 3) Entenda custos e margem

- **fixos:** aluguel, internet, ferramentas
- **variáveis:** material, taxas, comissão
- **margem:** quanto sobra por atendimento

**Atalho:** Preço mínimo = (custos fixos ÷ atendimentos) + custo variável + margem

![Controle de custos](${img.planning})

## 4) Crie 3 reservas (mesmo pequenas)

- impostos/taxas
- manutenção/equipamentos
- emergência

Comece com 5% / 5% / 5%.

## 5) Use agenda como base do financeiro

Sua agenda mostra previsão de receita:

- atendimentos/semana
- ticket médio
- metas

Quando a agenda está organizada, o financeiro fica previsível.

---

✅ Crie seu link público de agendamento e organize sua agenda para prever receita e bater metas.`,
  },

  {
    slug: "instagram-como-ferramenta-de-marketing-com-link-de-agendamento-na-bio",
    title: "O uso do Instagram como ferramenta de marketing",
    excerpt: "Transforme seu Instagram em um canal de agendamentos usando o link público do Você Agenda na bio.",
    category: "Marketing",
    dateLabel: "12 Fev, 2026",
    readingTime: "7 min",
    cover: { src: img.instagram, alt: "Instagram e marketing no celular" },
    content: `# O uso do Instagram como ferramenta de marketing: como lotar sua agenda com o link na bio

Quando bem configurado, o Instagram vira um funil simples: conteúdo → confiança → clique → agendamento. O passo mais importante é ter um link claro na bio levando direto para o seu link público de agendamentos.

![Instagram marketing](${img.social})

## 1) Ajuste seu perfil para "vender sem parecer vendedor"

Seu perfil precisa responder em 5 segundos: o que você faz, para quem, onde atende e como agenda.

**Bio pronta:**
✅ {serviço} em {cidade/bairro}
⭐ Especialista em {diferencial}
📅 Agende em 30s no link abaixo 👇

No campo "site", coloque o seu link público de agendamento.

## 2) Faça do link na bio o seu CTA central

Use o mesmo destino em:

- bio (sempre)
- stories (sticker de link)
- destaque "Agendar"
- DM (direcionar para o link)

Menos confusão = mais conversão.

![Stories e engajamento](${img.phone})

## 3) Fixe 3 posts que viram seu "mini-site"

1. Quem sou / especialidade
2. Prova social
3. Como funciona + "link na bio"

**Legenda pronta (post 3):** "Para agendar: clique no link da bio, escolha serviço e horário ✅"

## 4) Stories diários que geram clique

Misture:

- bastidores
- agenda da semana ("2 vagas na quinta")
- prova social
- dica rápida
- CTA: "link na bio"

## 5) Destaques obrigatórios

Crie: Agendar, Serviços, Valores, Resultados, Dúvidas, Local.

No destaque "Agendar", deixe sempre o story com instrução: "Para agendar: clique no link da bio ✅"

## 6) Script de DM (para não virar secretária manual)

**Resposta rápida:** "Oi! 😊 Para agilizar, o agendamento é pelo link da bio (leva 30s). Se me disser o serviço, eu te ajudo a escolher o melhor horário."

---

✅ Crie seu link público de agendamento e coloque no campo "site" do Instagram hoje.`,
  },

  {
    slug: "como-agregar-valor-ao-seu-negocio-com-produtos",
    title: "Como agregar valor ao seu negócio com produtos",
    excerpt: "Aumente ticket médio e lucratividade com produtos certos, sem virar loja.",
    category: "Dicas",
    dateLabel: "15 Fev, 2026",
    readingTime: "6 min",
    cover: { src: img.products, alt: "Produtos e vitrine para agregar valor ao serviço" },
    content: `# Como agregar valor ao seu negócio com produtos (sem parecer empurrão)

Vender produtos pode aumentar o ticket médio, melhorar o resultado do cliente e criar recorrência. O segredo é produto certo no momento certo.

## 1) Produto como continuação do serviço

**Pergunta guia:** "O que o cliente precisa para manter o resultado por mais tempo?"

**Exemplos:**

- salão/barbearia: finalizadores, shampoo, óleo
- estética: home care, protetor solar
- assistência técnica: película, carregador original, limpeza preventiva

## 2) Tenha poucos produtos (curadoria)

Comece com 5 a 10 itens:

- 2 entrada
- 2 intermediários
- 1 premium

Curadoria pequena vende mais do que "prateleira infinita".

## 3) Recomende como profissional

Troque a pergunta de venda por recomendação técnica:

❌ "Quer levar?"
✅ "Para manter esse resultado, recomendo esse aqui. Quer que eu separe?"

## 4) Crie combos por benefício (não por desconto)

- serviço + manutenção
- serviço + kit
- serviço + garantia (quando fizer sentido)

## 5) A frase de 10 segundos no final do atendimento

"Para manter esse resultado até a próxima visita, use {produto} 3x na semana. Quer que eu separe pra você?"

## 6) Produto puxa retorno

"Daqui a 3 semanas fazemos manutenção. Quer que eu já deixe pré-agendado?"

---

✅ Crie seu link público de agendamento para facilitar retornos e manutenção.`,
  },

  {
    slug: "como-precificar-servicos-e-vender-pacotes",
    title: "Como precificar serviços e vender pacotes sem dar desconto demais",
    excerpt: "Método simples para definir preço, aumentar ticket médio e criar pacotes inteligentes.",
    category: "Finanças",
    dateLabel: "18 Fev, 2026",
    readingTime: "7 min",
    cover: { src: img.pricing, alt: "Precificação e planejamento de negócios" },
    content: `# Como precificar serviços e vender pacotes sem dar desconto demais

Desconto demais destrói margem. O melhor é precificar com método e vender pacotes com benefício.

## 1) Método simples de precificação

1. custo por hora (fixos ÷ horas produtivas)
2. custo variável por atendimento
3. margem desejada
4. ajuste por demanda (horários disputados valem mais)

## 2) Como subir ticket médio sem parecer caro

- adicione um serviço complementar
- ofereça finalização/premium
- venda manutenção (produto ou retorno)

## 3) Pacotes que funcionam (benefício > desconto)

Em vez de "20% off", ofereça:

- prioridade de horário
- suporte por WhatsApp
- bônus na 5ª compra
- avaliação/diagnóstico incluso

## 4) Frase pronta para vender pacote

"Se você fizer {x} sessões no mês, o resultado vem mais rápido. Posso montar um pacote com prioridade de horários pra você?"

## 5) Tabela de preços: transparência gera confiança

Mostre preços no Instagram, no link de agendamento e no WhatsApp. Cliente que sabe o preço antes chega mais decidido e falta menos.

---

✅ Crie seu link público de agendamento e ofereça pacotes com horários fixos.`,
  },

  {
    slug: "como-aparecer-no-google-meu-negocio",
    title: "Como aparecer no Google com seu negócio local",
    excerpt: "Configure o Google Meu Negócio em 15 minutos e apareça para clientes que buscam seus serviços na sua cidade.",
    category: "Marketing",
    dateLabel: "20 Fev, 2026",
    readingTime: "6 min",
    cover: { src: img.google, alt: "Busca no Google para negócios locais" },
    content: `# Como aparecer no Google com seu negócio local

Quando alguém busca "cabeleireiro perto de mim" ou "manicure em {cidade}", o Google exibe um mapa com 3 resultados antes de qualquer site. Esse bloco se chama Google Meu Negócio (GMB) e é gratuito. Quem não está lá, simplesmente não existe para esse cliente.

## 1) Crie ou reivindique seu perfil

Acesse business.google.com e busque pelo nome do seu negócio. Se já existir, reivindique. Se não, crie do zero.

Dados obrigatórios:

- nome exato (igual ao Instagram e WhatsApp)
- categoria principal (ex.: "Salão de beleza", "Barbearia")
- endereço ou área de atendimento
- telefone e link de agendamento
- horário de funcionamento

## 2) Fotos que convertem

Perfis com fotos recebem muito mais cliques. Adicione:

- fachada (para quem vai presencialmente)
- ambiente interno
- antes e depois dos serviços
- você trabalhando

Atualize pelo menos 1 foto por mês.

## 3) Peça avaliações (e responda todas)

Avaliações são o principal fator de ranqueamento local. Script simples:

"Obrigado pela visita! Se puder, deixa uma avaliação no Google — ajuda muito: {link}"

Responda todas as avaliações, positivas e negativas. Isso mostra que você é ativo.

## 4) Posts no GMB (sim, existe isso)

Você pode publicar ofertas, novidades e eventos diretamente no perfil. Aparecem nos resultados de busca. Use para:

- promoção da semana
- novo serviço
- horários especiais

## 5) Coloque o link de agendamento no perfil

No campo "Site" ou "Reservas", coloque seu link público de agendamento. Clientes que chegam pelo Google podem agendar sem precisar ligar ou mandar mensagem.

## Checklist rápido

- Perfil verificado
- Fotos atualizadas
- Horário correto
- Link de agendamento
- Pelo menos 10 avaliações

---

✅ Coloque seu link público de agendamento no Google Meu Negócio e converta buscas em agendamentos diretos.`,
  },

  {
    slug: "como-fidelizar-clientes-e-aumentar-retorno",
    title: "Como fidelizar clientes e aumentar o retorno",
    excerpt: "Estratégias simples para transformar clientes ocasionais em clientes recorrentes e aumentar sua receita previsível.",
    category: "Dicas",
    dateLabel: "22 Fev, 2026",
    readingTime: "6 min",
    cover: { src: img.fidelidade, alt: "Relacionamento e fidelização de clientes" },
    content: `# Como fidelizar clientes e aumentar o retorno

Conquistar um novo cliente custa entre 5 e 7 vezes mais do que manter um existente. Fidelização não é sobre desconto: é sobre experiência, consistência e relacionamento.

## 1) O retorno começa no atendimento atual

A fidelização começa antes do cliente sair. No final de cada atendimento:

- confirme o resultado
- recomende o próximo passo (produto, retorno, manutenção)
- sugira já agendar o próximo horário

**Frase:** "Para manter esse resultado, o ideal é retornar em {x} semanas. Quer que eu já deixe reservado?"

## 2) Pós-atendimento no dia seguinte

Uma mensagem simples no dia seguinte aumenta muito a percepção de cuidado:

"Oi, {nome}! Tudo bem com {serviço}? Qualquer dúvida, estou por aqui 😊"

Isso diferencia você de 90% dos concorrentes.

## 3) Lembrete de retorno (antes de sumir)

Configure um lembrete para 1 semana antes do prazo ideal de retorno:

"Oi, {nome}! Já faz {x} semanas desde seu último {serviço}. Quer garantir seu horário? {link}"

## 4) Programa de fidelidade simples

Não precisa de app. Um cartão físico ou controle manual já funciona:

- a cada 5 atendimentos, 1 brinde ou desconto
- aniversário: mensagem + benefício

O que importa é consistência.

## 5) Reativação de clientes inativos

Clientes que sumiram há 60+ dias merecem uma mensagem direta:

"Oi, {nome}! Faz um tempo que não te vejo por aqui. Tenho horários disponíveis essa semana — quer retomar? {link}"

Taxa de retorno costuma ser alta porque o cliente já te conhece.

## 6) Peça indicação (no momento certo)

O melhor momento é logo após um resultado positivo:

"Fico feliz que tenha gostado! Se conhecer alguém que precise de {serviço}, me indica? 😊"

---

✅ Use o Você Agenda para programar lembretes automáticos de retorno e nunca mais perder um cliente por esquecimento.`,
  },

  {
    slug: "como-organizar-sua-agenda-e-parar-de-perder-tempo",
    title: "Como organizar sua agenda e parar de perder tempo",
    excerpt: "Técnicas práticas para profissionais autônomos organizarem horários, reduzirem buracos na agenda e atenderem mais.",
    category: "Dicas",
    dateLabel: "25 Fev, 2026",
    readingTime: "5 min",
    cover: { src: img.agenda, alt: "Organização de agenda e produtividade" },
    content: `# Como organizar sua agenda e parar de perder tempo

Agenda bagunçada = dinheiro perdido. Buracos entre atendimentos, horários mal distribuídos e confirmações manuais consomem horas que poderiam ser produtivas. Veja como organizar de forma simples.

## 1) Defina blocos de atendimento

Em vez de aceitar qualquer horário, crie blocos fixos:

- manhã: 8h às 12h
- tarde: 14h às 18h

Isso reduz deslocamento (se for a domicílio), concentra energia e facilita planejamento pessoal.

## 2) Estabeleça tempo mínimo entre atendimentos

Sempre reserve 10 a 15 minutos entre um atendimento e outro para:

- limpeza/organização
- anotações
- responder mensagens urgentes

Sem esse buffer, um atraso contamina o dia inteiro.

## 3) Use link público de agendamento (e pare de agendar no WhatsApp)

Agendar manualmente no WhatsApp consome tempo e gera erros. Com um link público:

- o cliente escolhe o horário disponível
- confirmação é automática
- você não precisa ficar negociando horário

## 4) Bloqueie horários pessoais antes de abrir a agenda

Reserve seus compromissos pessoais primeiro (academia, escola dos filhos, almoço). O que sobrar é para atendimento. Não o contrário.

## 5) Revise a agenda toda segunda-feira

Dedique 10 minutos para:

- confirmar atendimentos da semana
- identificar buracos
- acionar lista de espera se necessário
- planejar materiais/produtos necessários

## 6) Analise os dados mensalmente

Responda:

- qual dia/horário tem mais atendimentos?
- qual serviço ocupa mais tempo?
- qual horário tem mais falta?

Com esses dados, você ajusta a agenda para maximizar receita e reduzir desperdício.

---

✅ Crie seu link público de agendamento e deixe o cliente escolher o horário — você só confirma.`,
  },
];
