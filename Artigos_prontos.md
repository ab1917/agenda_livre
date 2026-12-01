Aqui está um **arquivo pronto** para você colar no seu projeto: `src/blog/posts.ts` com os **6 posts completos**, cada um com:

* `cover.src` com **link público de imagem**
* imagem **dentro do conteúdo** (no topo do artigo) via Markdown `![...](...)`
* `slug`, `category`, `dateLabel`, `readingTime`, `excerpt`

> Observação rápida: usei imagens públicas do Unsplash via `source.unsplash.com` (link público e simples). Se você preferir imagens fixas (sempre a mesma), eu troco por URLs “images.unsplash.com” com IDs específicos.

```ts
// src/blog/posts.ts
export type BlogCategory = "Dicas" | "Marketing" | "Finanças";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  dateLabel: string; // ex: "08 Fev, 2026"
  readingTime: string; // ex: "6 min"
  cover: {
    type: "image";
    src: string; // public image url
    alt: string;
  };
  content: string; // Markdown
};

const img = {
  noshow: "https://source.unsplash.com/featured/1200x720/?calendar,appointment,meeting",
  whatsapp: "https://source.unsplash.com/featured/1200x720/?whatsapp,chat,smartphone,business",
  finance: "https://source.unsplash.com/featured/1200x720/?finance,calculator,coins,budget",
  instagram: "https://source.unsplash.com/featured/1200x720/?instagram,social-media,marketing,phone",
  products: "https://source.unsplash.com/featured/1200x720/?product,retail,cosmetics,barbershop",
  pricing: "https://source.unsplash.com/featured/1200x720/?pricing,calculator,business,planning",
};

export const blogPosts: BlogPost[] = [
  {
    slug: "como-reduzir-faltas-em-agendamentos",
    title: "Como reduzir faltas em agendamentos",
    excerpt: "Descubra 5 estratégias comprovadas para garantir que seus clientes compareçam.",
    category: "Dicas",
    dateLabel: "08 Fev, 2026",
    readingTime: "6 min",
    cover: {
      type: "image",
      src: img.noshow,
      alt: "Agenda e compromisso marcado",
    },
    content: `![Agenda e compromisso marcado](${img.noshow})

# Como reduzir faltas em agendamentos: 5 estratégias que funcionam de verdade
Faltas (no-show) são um dos maiores “ralos” de dinheiro para quem atende por horário: você perde tempo, receita e ainda bagunça a agenda. A boa notícia é que dá para reduzir drasticamente com processos simples e consistentes.

## 1) Confirmação automática em dois momentos (D-1 e H-2)
Muita falta acontece por esquecimento. Configure dois pontos:
- No dia anterior (D-1): confirmação de presença
- 2 horas antes (H-2): lembrete rápido + localização + instrução

Modelo (D-1):
“Olá, {nome}! Confirmando seu horário amanhã às {hora}. Posso manter confirmado? ✅”

Modelo (H-2):
“Lembrete: seu agendamento é às {hora}. Endereço: {endereco}. Qualquer imprevisto, me avise por aqui 🙌”

Dica: ofereça resposta fácil (“Confirmo ✅ / Preciso remarcar 🔁”). Quanto mais fácil responder, mais confirmação você recebe.

## 2) Deixe regras claras no momento do agendamento
Cliente odeia surpresa. Mostre as regras antes de confirmar:
- tolerância de atraso (ex.: 10 min)
- remarcação (ex.: até 6h antes)
- cancelamento
- sinal (quando aplicável)

Texto curto (educado e eficiente):
“Para organizar a agenda: remarcações até 6h antes. Atrasos acima de 10 min podem exigir reagendamento.”

## 3) Peça um microcompromisso (um clique)
Quanto mais fácil confirmar, maior o comprometimento:
- “Me mande OK para confirmar”
- “Responda 1 para confirmar”
- Link de confirmação

Isso reduz faltas sem precisar ser rígido e sem afastar cliente.

## 4) Use lista de espera (e preencha buracos)
Mesmo com boas práticas, algumas faltas vão acontecer. O que muda seu financeiro é ter um plano:
- lista de espera por serviço
- mensagem pronta quando abre vaga

Exemplo:
“Abriu uma vaga hoje às {hora}. Quer aproveitar?”

## 5) Identifique padrões e ataque a causa
Após 2–4 semanas, revise:
- qual serviço tem mais falta?
- qual dia/horário?
- novos clientes faltam mais que recorrentes?

Ações rápidas:
- novos clientes: reforçar confirmação + instruções
- horários “de risco”: pedir sinal ou confirmar mais cedo
- serviço longo: preparar cliente (“chegue 10 min antes”, etc.)

## Checklist para aplicar hoje
- Mensagem D-1 e H-2
- Política visível antes de confirmar
- CTA simples de confirmação
- Lista de espera ativa
- Revisão quinzenal de padrões

## CTA
✅ Crie seu link público de agendamento e ative confirmações automáticas para reduzir no-show.  
📣 Compartilhe no Instagram: “Agende pelo link da bio” e deixe o cliente escolher o melhor horário.
`,
  },

  {
    slug: "whatsapp-business-o-guia-definitivo",
    title: "WhatsApp Business: O guia definitivo",
    excerpt: "Tudo o que você precisa saber para transformar seu WhatsApp em uma máquina de vendas.",
    category: "Marketing",
    dateLabel: "05 Fev, 2026",
    readingTime: "7 min",
    cover: {
      type: "image",
      src: img.whatsapp,
      alt: "Atendimento no WhatsApp com smartphone",
    },
    content: `![Atendimento no WhatsApp com smartphone](${img.whatsapp})

# WhatsApp Business: o guia definitivo para vender e lotar agenda
O WhatsApp é o “balcão” mais importante do Brasil. Só que muita gente usa do jeito errado: conversa demais, responde tarde e perde cliente. Com WhatsApp Business + processo, você transforma atendimento em agendamentos confirmados.

## 1) Ajuste seu perfil para gerar confiança
No WhatsApp Business:
- foto profissional (ou logo)
- nome consistente com Instagram/Google
- endereço/área de atendimento
- horário de funcionamento
- link público de agendamento

Bio curta que funciona:
“Agende em 30s ✅ | Confirmação automática | Atendimento rápido”

## 2) Catálogo como “cardápio de serviços”
O catálogo reduz perguntas repetidas. Para cada serviço:
- nome
- preço (ou “a partir de”)
- duração
- preparo (se houver)
- link (quando fizer sentido)

## 3) Mensagens automáticas sem parecer robô
Configure:
- saudação
- ausência
- respostas rápidas

Saudação (modelo):
“Oi! 👋 Para agilizar: me diga 1) serviço 2) dia preferido 3) bairro. Se quiser, agende direto: {link}”

Ausência (modelo):
“Recebi sua mensagem 🙌 Amanhã às 8h eu te respondo. Se preferir, agende direto: {link}”

## 4) Etiquetas: seu mini-CRM dentro do WhatsApp
Sugestões:
- Novo lead
- Pediu preço
- Aguardando confirmação
- Agendado
- Pós-atendimento
- Reativação

Todo dia, “zere” as conversas pendentes com etiquetas.

## 5) Fluxo simples que vende (script pronto)
1 pergunta → 2 opções → link → confirmação

Script:
“Perfeito! Tenho {dia} às {hora1} ou {dia2} às {hora2}. Qual prefere? ✅
Para garantir, finalize aqui: {link}”

## 6) Pós-atendimento que traz o cliente de volta
Mensagem:
“Obrigado, {nome}! 🙌 Se puder, deixa uma avaliação? {link_avaliacao}
Quer que eu programe um retorno para {x} semanas?”

## CTA
✅ Crie seu link público de agendamento e pare de perder cliente por demora no WhatsApp.  
📣 Compartilhe no Instagram: coloque o link na bio e use nos stories para agendar em 1 clique.
`,
  },

  {
    slug: "gestao-financeira-para-autonomos",
    title: "Gestão financeira para autônomos",
    excerpt: "Aprenda a separar suas finanças pessoais das empresariais de forma simples.",
    category: "Finanças",
    dateLabel: "01 Fev, 2026",
    readingTime: "6 min",
    cover: {
      type: "image",
      src: img.finance,
      alt: "Planejamento financeiro e orçamento",
    },
    content: `![Planejamento financeiro e orçamento](${img.finance})

# Gestão financeira para autônomos: o básico bem feito que dá lucro
Se você não controla entradas/saídas, você trabalha muito e sente que “não sobra nada”. A solução não é planilha complexa: é rotina e separação.

## 1) Separe finanças pessoais do trabalho
Regra de ouro:
- uma conta (ou carteira) do negócio
- outra pessoal

Se não der para duas contas, use dois “bolsos”: Caixa do negócio e Caixa pessoal.

## 2) Defina pró-labore (um “salário”)
Escolha um valor base e datas fixas para se pagar (ex.: dia 5 e 20). Isso evita “puxar do caixa” sem perceber.

## 3) Entenda custos e margem
- fixos: aluguel, internet, ferramentas
- variáveis: material, taxas, comissão
- margem: quanto sobra por atendimento

Atalho:
Preço mínimo = (custos fixos ÷ atendimentos) + custo variável + margem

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

## CTA
✅ Crie seu link público de agendamento e organize sua agenda para prever receita e bater metas.  
📣 Compartilhe no Instagram: “Agende pelo link da bio” para reduzir tempo no direct e aumentar conversões.
`,
  },

  {
    slug: "instagram-como-ferramenta-de-marketing-com-link-de-agendamento-na-bio",
    title: "O uso do Instagram como ferramenta de marketing",
    excerpt: "Transforme seu Instagram em um canal de agendamentos usando o link público do Você Agenda na bio.",
    category: "Marketing",
    dateLabel: "12 Fev, 2026",
    readingTime: "7 min",
    cover: {
      type: "image",
      src: img.instagram,
      alt: "Instagram e marketing no celular",
    },
    content: `![Instagram e marketing no celular](${img.instagram})

# O uso do Instagram como ferramenta de marketing: como lotar sua agenda com o link na bio
Quando bem configurado, o Instagram vira um funil simples: conteúdo → confiança → clique → agendamento. O passo mais importante é ter um link claro na bio levando direto para o seu link público de agendamentos.

## 1) Ajuste seu perfil para “vender sem parecer vendedor”
Seu perfil precisa responder em 5 segundos:
- o que você faz
- para quem
- onde atende
- como agenda

Bio pronta (copiar e adaptar):
✅ {serviço} em {cidade/bairro}  
⭐ Especialista em {diferencial}  
📅 Agende em 30s no link abaixo 👇

No campo “site”, coloque o seu link público de agendamento.

## 2) Faça do link na bio o seu CTA central
Use o mesmo destino em:
- bio (sempre)
- stories (sticker de link)
- destaque “Agendar”
- DM (direcionar para o link)

Menos confusão = mais conversão.

## 3) Fixe 3 posts que viram seu “mini-site”
1) Quem sou / especialidade  
2) Prova social  
3) Como funciona + “link na bio”

Legenda pronta (post 3):
“Para agendar: clique no link da bio, escolha serviço e horário ✅”

## 4) Stories diários que geram clique
Misture:
- bastidores
- agenda da semana (“2 vagas na quinta”)
- prova social
- dica rápida
- CTA: “link na bio”

## 5) Destaques obrigatórios
Crie:
- Agendar
- Serviços
- Valores
- Resultados
- Dúvidas
- Local

No destaque “Agendar”, deixe sempre o story com instrução:
“Para agendar: clique no link da bio ✅”

## 6) Script de DM (para não virar secretária manual)
Resposta rápida:
“Oi! 😊 Para agilizar, o agendamento é pelo link da bio (leva 30s).
Se me disser o serviço, eu te ajudo a escolher o melhor horário.”

## Bloco pronto — Destaque “AGENDAR” (story por story)
Copie e poste em sequência nos Stories. Depois, salve nos Destaques com o nome AGENDAR.

Story 1:
“Quer agendar comigo em 30 segundos? ✅”

Story 2:
“É só clicar no link da minha bio 👆”

Story 3:
“Você escolhe o serviço + o melhor horário 📅”

Story 4:
“Recebe confirmação automática no WhatsApp 💬”

Story 5:
“Olha o que os clientes dizem ⭐⭐⭐⭐⭐”

Story 6:
“Pronto! Link na bio para agendar agora 👆✅”

## CTA
✅ Crie seu link público de agendamento e coloque no campo “site” do Instagram hoje.  
📣 Compartilhe no Instagram: poste o destaque “AGENDAR” e repita o CTA nos stories (“link na bio”).
`,
  },

  {
    slug: "como-agregar-valor-ao-seu-negocio-com-produtos",
    title: "Como agregar valor ao seu negócio com produtos",
    excerpt: "Aumente ticket médio e lucratividade com produtos certos, sem virar loja.",
    category: "Dicas",
    dateLabel: "15 Fev, 2026",
    readingTime: "6 min",
    cover: {
      type: "image",
      src: img.products,
      alt: "Produtos e vitrine para agregar valor ao serviço",
    },
    content: `![Produtos e vitrine para agregar valor ao serviço](${img.products})

# Como agregar valor ao seu negócio com produtos (sem parecer empurrão)
Vender produtos pode aumentar o ticket médio, melhorar o resultado do cliente e criar recorrência. O segredo é produto certo no momento certo.

## 1) Produto como continuação do serviço
Pergunta guia:
“O que o cliente precisa para manter o resultado por mais tempo?”

Exemplos:
- salão/barbearia: finalizadores, shampoo, óleo
- estética: home care, protetor solar
- assistência técnica: película, carregador original, limpeza preventiva

## 2) Tenha poucos produtos (curadoria)
Comece com 5 a 10 itens:
- 2 entrada
- 2 intermediários
- 1 premium

Curadoria pequena vende mais do que “prateleira infinita”.

## 3) Recomende como profissional
Troque a pergunta de venda por recomendação técnica:
❌ “Quer levar?”  
✅ “Para manter esse resultado, recomendo esse aqui. Quer que eu separe?”

## 4) Crie combos por benefício (não por desconto)
- serviço + manutenção
- serviço + kit
- serviço + garantia (quando fizer sentido)

## 5) A frase de 10 segundos no final do atendimento
“Para manter esse resultado até a próxima visita, use {produto} 3x na semana.
Quer que eu separe pra você?”

## 6) Produto puxa retorno
“Daqui a 3 semanas fazemos manutenção. Quer que eu já deixe pré-agendado?”

## CTA
✅ Crie seu link público de agendamento para facilitar retornos e manutenção (o cliente escolhe o horário).  
📣 Compartilhe no Instagram: “Kit de manutenção disponível — agende retorno pelo link da bio”.
`,
  },

  {
    slug: "como-precificar-servicos-e-vender-pacotes",
    title: "Como precificar serviços e vender pacotes sem dar desconto demais",
    excerpt: "Método simples para definir preço, aumentar ticket médio e criar pacotes inteligentes.",
    category: "Finanças",
    dateLabel: "18 Fev, 2026",
    readingTime: "7 min",
    cover: {
      type: "image",
      src: img.pricing,
      alt: "Precificação e planejamento de negócios",
    },
    content: `![Precificação e planejamento de negócios](${img.pricing})

# Como precificar serviços e vender pacotes sem dar desconto demais
Desconto demais destrói margem. O melhor é precificar com método e vender pacotes com benefício.

## 1) Método simples de precificação
1) custo por hora (fixos ÷ horas produtivas)  
2) custo variável por atendimento  
3) margem desejada  
4) ajuste por demanda (horários disputados valem mais)

## 2) Como subir ticket médio sem parecer caro
- adicione um serviço complementar
- ofereça finalização/premium
- venda manutenção (produto ou retorno)

## 3) Pacotes que funcionam (benefício > desconto)
Em vez de “20% off”, ofereça:
- prioridade de horário
- suporte por WhatsApp
- bônus na 5ª compra
- avaliação/diagnóstico incluso

## 4) Frase pronta para vender pacote
“Se você fizer {x} sessões no mês, o resultado vem mais rápido.
Posso montar um pacote com prioridade de horários pra você?”

## CTA
✅ Crie seu link público de agendamento e ofereça pacotes com horários fixos (o cliente agenda em 30s).  
📣 Compartilhe no Instagram: “Pacote mensal com prioridade — link na bio”.
`,
  },
];
```

Se você me mandar (ou colar) o seu `BlogListPage`/`BlogPostPage` atual, eu já ajusto para:

* exibir a imagem do `cover` no card **e**
* renderizar o Markdown com melhor suporte (títulos, listas, negrito, links) usando `react-markdown` (mantendo a sua stack e visual).
