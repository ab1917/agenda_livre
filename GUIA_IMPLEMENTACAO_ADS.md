# 🚀 Guia Prático de Implementação - Google Ads e Meta Ads

## ⚡ INÍCIO RÁPIDO - CHECKLIST DOS PRIMEIROS 7 DIAS

### DIA 1: Configuração de Tracking

#### 1.1 Instalar Meta Pixel (Facebook/Instagram)
```bash
# Adicionar ao index.html antes do </head>
```

**Passo a passo**:
1. Acesse: https://business.facebook.com/events_manager
2. Clique em "Conectar Fontes de Dados" → "Web" → "Meta Pixel"
3. Dê um nome: "Você Agenda - Pixel Principal"
4. Copie o código do pixel
5. Cole no arquivo `index.html` antes da tag `</head>`

**Código para adicionar**:
```html
<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', 'SEU_PIXEL_ID_AQUI');
fbq('track', 'PageView');
</script>
<noscript>
<img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=SEU_PIXEL_ID_AQUI&ev=PageView&noscript=1"/>
</noscript>
<!-- End Meta Pixel Code -->
```

#### 1.2 Configurar Eventos de Conversão

**Adicionar no código da aplicação**:

```typescript
// src/utils/metaPixel.ts
export const trackMetaEvent = (eventName: string, data?: any) => {
  if (typeof window !== 'undefined' && (window as any).fbq) {
    (window as any).fbq('track', eventName, data);
  }
};

// Eventos para rastrear:
// 1. Cadastro iniciado
trackMetaEvent('Lead', { content_name: 'Signup Started' });

// 2. Cadastro completo
trackMetaEvent('CompleteRegistration', { 
  value: 0, 
  currency: 'BRL' 
});

// 3. Visualização de planos
trackMetaEvent('ViewContent', { 
  content_name: 'Plans Page',
  content_category: 'Pricing'
});

// 4. Início de assinatura
trackMetaEvent('StartTrial', { 
  value: 0,
  currency: 'BRL',
  predicted_ltv: 600
});

// 5. Assinatura paga
trackMetaEvent('Subscribe', { 
  value: 29.90,
  currency: 'BRL',
  subscription_id: 'sub_xxx'
});
```

#### 1.3 Instalar Google Tag Manager

1. Acesse: https://tagmanager.google.com
2. Crie uma conta: "Você Agenda"
3. Crie um contêiner: "voceagenda.app" (Web)
4. Copie o código do GTM

**Adicionar no index.html**:
```html
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-XXXXXXX');</script>
<!-- End Google Tag Manager -->

<!-- Google Tag Manager (noscript) - Adicionar após <body> -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-XXXXXXX"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
```

---

### DIA 2: Criar Contas de Anúncios

#### 2.1 Meta Business Manager

**Passo a passo**:
1. Acesse: https://business.facebook.com
2. Clique em "Criar Conta"
3. Nome da empresa: "AB7DIGITAL SOLUCOES DIGITAIS LTDA"
4. Seu nome e e-mail de trabalho
5. Adicione detalhes da empresa:
   - CNPJ: 65.354.836/0001-30
   - Endereço comercial
   - Telefone comercial

**Configurações importantes**:
- Adicione método de pagamento (cartão de crédito)
- Configure limite de gastos diário: R$ 200 (inicial)
- Ative autenticação de dois fatores

#### 2.2 Conta de Anúncios Meta

1. No Business Manager, vá em "Configurações de Negócios"
2. Clique em "Contas de Anúncios" → "Adicionar"
3. Selecione "Criar uma nova conta de anúncios"
4. Nome: "Você Agenda - Produção"
5. Fuso horário: (GMT-03:00) Brasília
6. Moeda: BRL (Real Brasileiro)

#### 2.3 Google Ads

**Passo a passo**:
1. Acesse: https://ads.google.com
2. Clique em "Começar agora"
3. Escolha "Modo Especialista" (não use o assistente)
4. Configure:
   - Nome da conta: "Você Agenda"
   - Fuso horário: (GMT-03:00) Brasília
   - Moeda: BRL
5. Adicione método de pagamento
6. Pule a criação de campanha (faremos manualmente)

---

### DIA 3-4: Produção de Criativos

#### 3.1 Criativos para Instagram Stories

**Especificações técnicas**:
- Formato: 1080x1920px (9:16)
- Formato de arquivo: MP4 ou MOV
- Duração: 15 segundos
- Tamanho máximo: 4GB
- Taxa de quadros: 30 FPS

**5 Vídeos para produzir**:

**Vídeo 1: Problema das Faltas**
```
Roteiro:
0-3s: Texto grande: "Você perde R$ 500/mês com clientes que faltam?"
3-6s: Mostra agenda com vários horários riscados
6-9s: Texto: "O Você Agenda resolve isso!"
9-12s: Mostra notificação WhatsApp sendo enviada
12-15s: CTA: "Teste 7 dias grátis" + Logo
```

**Vídeo 2: Economia de Tempo**
```
Roteiro:
0-3s: "Quanto tempo você gasta organizando sua agenda?"
3-6s: Mostra pessoa estressada com papéis
6-9s: Transição para app limpo e organizado
9-12s: "Economize 10h por semana"
12-15s: CTA + Logo
```

**Vídeo 3: WhatsApp Automático**
```
Roteiro:
0-3s: Celular recebendo várias mensagens de clientes
3-6s: "Cansado de responder a mesma coisa?"
6-9s: Mostra confirmação automática sendo enviada
9-12s: "Automatize com Você Agenda"
12-15s: CTA + Logo
```

**Vídeo 4: Depoimento**
```
Roteiro:
0-3s: Foto do profissional + nome + profissão
3-8s: "Antes eu perdia 3h por dia com agenda"
8-12s: "Hoje levo 5 minutos e faturei 40% mais"
12-15s: CTA + Logo
```

**Vídeo 5: Demonstração Rápida**
```
Roteiro:
0-3s: "Veja como é fácil"
3-6s: Cliente agendando pelo celular
6-9s: Profissional recebendo notificação
9-12s: Confirmação automática enviada
12-15s: CTA + Logo
```

#### 3.2 Imagens para Feed (Carrossel)

**Especificações**:
- Formato: 1080x1080px (1:1)
- Formato de arquivo: JPG ou PNG
- 5 cards por carrossel

**Carrossel 1: Benefícios**
```
Card 1: "Você perde dinheiro com faltas?" (Problema)
Card 2: "70% menos faltas" (Benefício 1)
Card 3: "10h economizadas por semana" (Benefício 2)
Card 4: "40% mais receita" (Benefício 3)
Card 5: "Teste 7 dias grátis" (CTA)
```

**Carrossel 2: Como Funciona**
```
Card 1: "Como funciona o Você Agenda?"
Card 2: "1. Cliente agenda online 24h"
Card 3: "2. Você recebe notificação"
Card 4: "3. Lembretes automáticos no WhatsApp"
Card 5: "Comece grátis hoje"
```

#### 3.3 Ferramentas para Criar Criativos

**Gratuitas**:
- Canva (https://canva.com) - Templates prontos
- CapCut (app mobile) - Edição de vídeo
- Unsplash (https://unsplash.com) - Fotos gratuitas

**Pagas** (recomendadas):
- Adobe Express (R$ 49/mês)
- Figma (R$ 60/mês)
- InVideo (R$ 99/mês)

---

### DIA 5: Configurar Primeira Campanha Meta

#### 5.1 Campanha de Teste - Awareness

**Passo a passo no Meta Ads Manager**:

1. Clique em "Criar" → "Campanha"
2. Escolha objetivo: "Reconhecimento"
3. Nome da campanha: "Awareness - Profissionais - Teste"
4. Orçamento da campanha: R$ 30/dia
5. Clique em "Avançar"

**Configuração do Conjunto de Anúncios**:
```
Nome: "Interesse - Empreendedorismo - BR"

Público:
- Localização: Brasil
  - Incluir: São Paulo, Rio de Janeiro, Belo Horizonte, Brasília, 
    Curitiba, Porto Alegre, Salvador, Fortaleza, Recife
- Idade: 25-50
- Gênero: Todos
- Idioma: Português (Brasil)

Segmentação Detalhada:
- Interesses:
  - Empreendedorismo
  - Pequenas empresas
  - Gestão de negócios
  - Produtividade
  
Posicionamentos:
- Automático (deixe o Meta otimizar)

Orçamento e Programação:
- Orçamento diário: R$ 30
- Data de início: Hoje
- Data de término: Sem data de término
```

**Criar Anúncio**:
```
Nome: "Stories - Problema Faltas - V1"

Formato: História única
Mídia: Upload do vídeo 1 (Problema das Faltas)

Texto principal:
"Cansado de clientes faltando? 😤

O Você Agenda envia lembretes automáticos no WhatsApp e reduz faltas em 70%!

✅ Teste 7 dias GRÁTIS
✅ Sem cartão de crédito

👆 Deslize para começar"

Chamada para ação: "Saiba mais"
URL do site: https://voceagenda.app/login?signup=true

Pixel: Selecione seu pixel
Evento de conversão: Lead
```

6. Clique em "Publicar"

#### 5.2 Criar Variações para Teste A/B

**Duplicar o anúncio 3 vezes e testar**:

**Variação A**: Copy focado em dor
```
"Você perde R$ 500+ por mês com clientes que faltam? 😰

Reduza faltas em 70% com lembretes automáticos no WhatsApp.

Teste 7 dias grátis 👇"
```

**Variação B**: Copy focado em benefício
```
"Economize 10 horas por semana e aumente sua receita em 40%! 💰

Automatize agendamentos, confirmações e lembretes.

Comece grátis agora 👇"
```

**Variação C**: Copy com prova social
```
"Mais de 500 profissionais já usam! ⭐

'Reduzi faltas em 70% e faturei 40% mais' - Maria, Cabeleireira

Teste grátis por 7 dias 👇"
```

---

### DIA 6: Configurar Primeira Campanha Google Ads

#### 6.1 Campanha de Pesquisa - Teste

**Passo a passo no Google Ads**:

1. Clique em "Campanhas" → "+ Nova campanha"
2. Objetivo: "Leads"
3. Tipo de campanha: "Pesquisa"
4. Nome: "Pesquisa - Agendamento Online - Teste"

**Configurações da Campanha**:
```
Redes:
- ✅ Rede de Pesquisa do Google
- ❌ Rede de Display (desmarcar)
- ❌ Parceiros de pesquisa (desmarcar)

Locais:
- Brasil
- Adicionar: São Paulo, Rio de Janeiro, Belo Horizonte, 
  Brasília, Curitiba, Porto Alegre

Idiomas:
- Português

Orçamento:
- R$ 50 por dia

Lances:
- Estratégia: "Maximizar conversões"
- Limite de CPA desejado: R$ 80

Extensões de anúncio:
- Adicionar depois (próximo passo)
```

**Criar Grupo de Anúncios**:
```
Nome: "Agendamento Online - Genérico"

Palavras-chave (Correspondência de Frase):
"sistema de agendamento online"
"plataforma de agendamento"
"software agendamento clientes"
"app para agendar clientes"
"sistema marcação consultas"
"agenda online profissionais"
"software gestão clientes"
"app agendamento whatsapp"

Lance padrão: R$ 3,00
```

**Criar Anúncio Responsivo de Pesquisa**:
```
Títulos (adicione 10-15):
1. Sistema de Agendamento Online
2. Reduza Faltas em 70% | Teste Grátis
3. Agenda Online com WhatsApp
4. Teste 7 Dias Grátis - Sem Cartão
5. Automatize Seus Agendamentos
6. Lembretes Automáticos WhatsApp
7. Gestão de Clientes Simplificada
8. Economize 10h por Semana
9. Aumente Sua Receita em 40%
10. Plataforma Completa de Agendamento

Descrições (adicione 4):
1. Plataforma completa de agendamento com lembretes automáticos no WhatsApp. Reduza faltas e aumente sua receita. Teste grátis por 7 dias!
2. Automatize confirmações, lembretes e cobranças. Interface simples. Suporte dedicado. Comece grátis hoje mesmo!
3. Agenda online + WhatsApp + Pagamentos em um só lugar. Sem complicação. Cancele quando quiser. Experimente grátis!
4. Profissionais economizam 10h/semana e faturam 40% mais. Junte-se a eles. Teste gratuito disponível!

URL final: https://voceagenda.app
Caminho 1: teste-gratis
Caminho 2: sem-cartao
```

#### 6.2 Adicionar Extensões

**Sitelinks**:
```
1. Ver Planos e Preços
   URL: https://voceagenda.app/plans
   Descrição: Escolha o plano ideal para seu negócio

2. Teste Grátis 7 Dias
   URL: https://voceagenda.app/login?signup=true
   Descrição: Comece agora sem cartão de crédito

3. Como Funciona
   URL: https://voceagenda.app/tutorials
   Descrição: Veja tutoriais e aprenda em minutos

4. Depoimentos
   URL: https://voceagenda.app/#testimonials
   Descrição: Veja o que nossos clientes dizem
```

**Snippets Estruturados**:
```
Tipo: Serviços
Valores:
- Agendamento Online 24h
- Lembretes Automáticos WhatsApp
- Gestão Financeira
- Relatórios Detalhados
- Suporte Dedicado
```

**Chamadas**:
```
1. Teste 7 Dias Grátis
2. Sem Cartão de Crédito
3. Cancele Quando Quiser
4. Suporte Dedicado
```

---

### DIA 7: Monitoramento e Otimização

#### 7.1 Dashboard de Métricas

**Criar planilha de acompanhamento diário**:

```
Data | Plataforma | Impressões | Cliques | CTR | CPC | Conversões | CPA | Gasto
-----|------------|------------|---------|-----|-----|------------|-----|------
01/03| Meta       | 10.000     | 200     | 2%  | R$1 | 10         | R$30| R$300
01/03| Google     | 5.000      | 150     | 3%  | R$2 | 8          | R$37| R$300
```

#### 7.2 Métricas para Monitorar

**Meta Ads** (verificar diariamente):
```
✅ Bom | ⚠️ Atenção | ❌ Pausar

CPM (Custo por Mil Impressões):
✅ < R$ 15 | ⚠️ R$ 15-25 | ❌ > R$ 25

CPC (Custo por Clique):
✅ < R$ 2 | ⚠️ R$ 2-4 | ❌ > R$ 4

CTR (Taxa de Cliques):
✅ > 2% | ⚠️ 1-2% | ❌ < 1%

CPA (Custo por Aquisição):
✅ < R$ 50 | ⚠️ R$ 50-80 | ❌ > R$ 80

Frequência:
✅ < 2 | ⚠️ 2-3 | ❌ > 3
```

**Google Ads** (verificar diariamente):
```
CPC:
✅ < R$ 4 | ⚠️ R$ 4-6 | ❌ > R$ 6

CTR:
✅ > 3% | ⚠️ 2-3% | ❌ < 2%

Taxa de Conversão:
✅ > 5% | ⚠️ 3-5% | ❌ < 3%

Quality Score:
✅ 8-10 | ⚠️ 6-7 | ❌ < 6

Taxa de Impressão:
✅ > 70% | ⚠️ 50-70% | ❌ < 50%
```

#### 7.3 Ações de Otimização

**Se CTR baixo (< 1%)**:
- Testar novos criativos
- Melhorar copy (mais direto, mais benefícios)
- Ajustar público (pode estar muito amplo)

**Se CPC alto (> R$ 4)**:
- Reduzir lance manual
- Melhorar Quality Score (relevância)
- Testar palavras-chave de cauda longa

**Se CPA alto (> R$ 80)**:
- Pausar anúncios ruins
- Focar orçamento nos melhores
- Melhorar landing page
- Adicionar remarketing

**Se Frequência alta (> 3)**:
- Expandir público
- Criar novos criativos
- Reduzir orçamento

---

## 📊 SEMANA 2-4: ESCALA E OTIMIZAÇÃO

### Semana 2: Análise e Ajustes

**Tarefas**:
1. Analisar dados da primeira semana
2. Pausar anúncios com CPA > R$ 80
3. Aumentar orçamento dos melhores em 20%
4. Criar 3 novos criativos baseados nos vencedores
5. Adicionar palavras-chave negativas no Google

**Palavras-chave negativas para adicionar**:
```
- grátis (para evitar quem só quer free)
- curso
- tutorial
- como fazer
- download
- pirata
- crack
```

### Semana 3: Remarketing

**Criar Campanha de Remarketing Meta**:
```
Público: Visitantes do site (últimos 7 dias)
Orçamento: R$ 30/dia
Criativo: "Volte e ganhe 50% OFF no primeiro mês!"
CTA: "Resgatar Desconto"
```

**Criar Campanha de Remarketing Google**:
```
Tipo: Display
Público: Visitantes da página de planos
Orçamento: R$ 20/dia
Banner: Oferta especial com urgência
```

### Semana 4: Lookalike e Expansão

**Criar Público Semelhante (Meta)**:
1. Vá em "Públicos"
2. Clique em "Criar Público" → "Público Semelhante"
3. Fonte: Conversões (últimos 30 dias)
4. Localização: Brasil
5. Tamanho: 1% (mais similar)

**Lançar nova campanha com Lookalike**:
```
Nome: "Conversão - Lookalike 1% - Conversores"
Orçamento: R$ 50/dia
Objetivo: Conversões
```

---

## 🎯 MÊS 2-3: OTIMIZAÇÃO AVANÇADA

### Estratégias Avançadas

#### 1. Funil Completo

**Topo de Funil** (Awareness):
- Orçamento: 30% (R$ 90/dia)
- Objetivo: Alcance
- Público: Frio (interesses)

**Meio de Funil** (Consideração):
- Orçamento: 40% (R$ 120/dia)
- Objetivo: Tráfego
- Público: Morno (engajamento, visitantes)

**Fundo de Funil** (Conversão):
- Orçamento: 30% (R$ 90/dia)
- Objetivo: Conversões
- Público: Quente (remarketing, lookalike)

#### 2. Segmentação por Profissão

**Criar campanhas específicas**:

**Campanha: Salões de Beleza**
```
Palavras-chave Google:
- sistema agendamento salão beleza
- app agenda cabeleireiro
- software salão de beleza

Interesses Meta:
- Beleza e cuidados pessoais
- Salões de beleza
- Cabeleireiros

Landing Page: /salao-de-beleza
Copy personalizado para o segmento
```

**Campanha: Psicólogos**
```
Palavras-chave Google:
- sistema agendamento psicólogo
- software consultório psicologia
- agenda online terapeuta

Interesses Meta:
- Psicologia
- Saúde mental
- Terapia

Landing Page: /psicologo
```

#### 3. Testes A/B Sistemáticos

**Testar semanalmente**:
- Semana 1: Headlines (3 variações)
- Semana 2: Criativos (3 variações)
- Semana 3: Públicos (3 variações)
- Semana 4: Ofertas (3 variações)

**Método**:
1. Criar 3 variações
2. Orçamento igual para todas (R$ 30/dia cada)
3. Rodar por 7 dias
4. Escolher vencedor
5. Pausar perdedores
6. Escalar vencedor (+50%)

---

## 💰 ORÇAMENTO E ESCALA

### Fase 1: Teste (Mês 1)
```
Meta Ads: R$ 60/dia = R$ 1.800/mês
Google Ads: R$ 40/dia = R$ 1.200/mês
Total: R$ 3.000/mês

Meta: 150 cadastros
CPA alvo: R$ 20
```

### Fase 2: Otimização (Mês 2-3)
```
Meta Ads: R$ 120/dia = R$ 3.600/mês
Google Ads: R$ 80/dia = R$ 2.400/mês
Total: R$ 6.000/mês

Meta: 400 cadastros
CPA alvo: R$ 15
```

### Fase 3: Escala (Mês 4-6)
```
Meta Ads: R$ 250/dia = R$ 7.500/mês
Google Ads: R$ 150/dia = R$ 4.500/mês
Total: R$ 12.000/mês

Meta: 1.000 cadastros
CPA alvo: R$ 12
```

### Fase 4: Crescimento (Mês 7+)
```
Meta Ads: R$ 500/dia = R$ 15.000/mês
Google Ads: R$ 300/dia = R$ 9.000/mês
Total: R$ 24.000/mês

Meta: 2.500 cadastros
CPA alvo: R$ 10
```

---

## 🚨 ALERTAS E TROUBLESHOOTING

### Problema: CPA muito alto

**Causas possíveis**:
- Público muito amplo
- Criativos ruins
- Landing page não converte
- Concorrência alta

**Soluções**:
1. Reduzir público (focar em cidades principais)
2. Testar novos criativos
3. Otimizar landing page (A/B test)
4. Adicionar palavras-chave negativas
5. Melhorar Quality Score

### Problema: CTR muito baixo

**Causas possíveis**:
- Copy não chama atenção
- Criativo não se destaca
- Público errado

**Soluções**:
1. Testar headlines mais impactantes
2. Usar números e estatísticas
3. Adicionar urgência/escassez
4. Melhorar primeira impressão (3 segundos)
5. Testar novos formatos (Reels, Stories)

### Problema: Muitas impressões, poucos cliques

**Causas possíveis**:
- Anúncio não relevante
- CTA fraco
- Público saturado

**Soluções**:
1. Revisar copy (mais direto)
2. CTA mais forte ("Teste Grátis Agora")
3. Expandir público
4. Pausar e criar novos criativos

---

## 📞 SUPORTE E RECURSOS

### Canais de Suporte

**Meta Ads**:
- Chat: https://business.facebook.com/business/help
- Telefone: 0800-878-0047
- Horário: Seg-Sex, 9h-18h

**Google Ads**:
- Chat: https://support.google.com/google-ads
- Telefone: 0800-727-4080
- Horário: Seg-Sex, 9h-18h

### Cursos Gratuitos

**Meta Blueprint**:
- https://www.facebook.com/business/learn
- Certificação gratuita
- 10-15 horas de conteúdo

**Google Skillshop**:
- https://skillshop.withgoogle.com
- Certificação Google Ads
- 8-12 horas de conteúdo

### Comunidades

**Grupos Facebook**:
- "Tráfego Pago Brasil"
- "Google Ads Brasil"
- "Empreendedores Digitais"

**Reddit**:
- r/PPC
- r/FacebookAds
- r/GoogleAds

---

## ✅ CHECKLIST FINAL

### Antes de Lançar
- [ ] Pixel Meta instalado e testado
- [ ] Google Tag Manager configurado
- [ ] Eventos de conversão funcionando
- [ ] Conta Meta Business criada
- [ ] Conta Google Ads criada
- [ ] Método de pagamento adicionado
- [ ] 10+ criativos prontos
- [ ] 20+ variações de copy
- [ ] Landing pages otimizadas
- [ ] Orçamento definido

### Primeira Semana
- [ ] Campanha Meta Awareness lançada
- [ ] Campanha Google Pesquisa lançada
- [ ] Monitoramento diário configurado
- [ ] Planilha de métricas criada
- [ ] Alertas configurados

### Primeiro Mês
- [ ] 3+ testes A/B realizados
- [ ] Remarketing configurado
- [ ] Lookalike criado
- [ ] Palavras-chave negativas adicionadas
- [ ] Primeiras otimizações feitas

---

**Última atualização**: Março 2026
**Versão**: 1.0
**Próxima revisão**: Após primeiro mês de campanhas
