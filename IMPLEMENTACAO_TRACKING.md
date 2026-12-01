# 📊 Implementação de Tracking - Guia Prático

## 🎯 Visão Geral

Este documento mostra como implementar o tracking de eventos nas páginas principais da aplicação para rastrear conversões no Meta Ads e Google Ads.

---

## 📦 Arquivos Criados

```
src/utils/
├── metaPixel.ts      # Funções para Meta Pixel (Facebook/Instagram)
├── googleAds.ts      # Funções para Google Ads
└── analytics.ts      # Consolidado (usa ambos)
```

---

## 🔧 PASSO 1: Adicionar Scripts no index.html

### Meta Pixel

Adicionar antes do `</head>` no arquivo `index.html`:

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
fbq('init', 'SEU_PIXEL_ID_AQUI'); // ⚠️ SUBSTITUIR PELO ID REAL
fbq('track', 'PageView');
</script>
<noscript>
<img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=SEU_PIXEL_ID_AQUI&ev=PageView&noscript=1"/>
</noscript>
<!-- End Meta Pixel Code -->
```

### Google Tag Manager (Recomendado)

Adicionar antes do `</head>`:

```html
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-XXXXXXX');</script>
<!-- End Google Tag Manager -->
```

Adicionar logo após `<body>`:

```html
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-XXXXXXX"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
```

---

## 💻 PASSO 2: Implementar Tracking nas Páginas

### 1. Landing Page (src/components/LandingPage.tsx)

```typescript
import { useEffect } from 'react';
import { trackPageView, trackCTAClick } from '@/utils/analytics';

const LandingPage = () => {
  // Rastrear visualização da página
  useEffect(() => {
    trackPageView('/');
  }, []);

  // Rastrear clique no botão "Começar Grátis"
  const handleStartFreeClick = () => {
    trackCTAClick('Começar Grátis', 'Hero Section');
    navigate('/login', { state: { isSignUp: true } });
  };

  return (
    <div>
      {/* Hero Section */}
      <button onClick={handleStartFreeClick}>
        Começar Grátis
      </button>
      
      {/* Outros CTAs */}
      <button onClick={() => {
        trackCTAClick('Ver Planos', 'Features Section');
        navigate('/plans');
      }}>
        Ver Planos
      </button>
    </div>
  );
};
```

### 2. Página de Cadastro (src/pages/Auth.tsx)

```typescript
import { trackSignupStarted, trackSignupCompleted } from '@/utils/analytics';

const Auth = () => {
  // Rastrear quando usuário começa a preencher o formulário
  const handleFormFocus = () => {
    trackSignupStarted();
  };

  // Rastrear quando cadastro é completado
  const handleSignupSuccess = async (userId: string) => {
    trackSignupCompleted(userId);
    
    // Redirecionar para setup
    navigate('/setup-profile');
  };

  return (
    <form onSubmit={handleSubmit}>
      <input 
        type="email" 
        onFocus={handleFormFocus}
        placeholder="Seu e-mail"
      />
      {/* Resto do formulário */}
    </form>
  );
};
```

### 3. Página de Planos (src/pages/PlansPage.tsx)

```typescript
import { useEffect } from 'react';
import { trackViewPlans, trackInitiateCheckout } from '@/utils/analytics';

const PlansPage = () => {
  // Rastrear visualização da página de planos
  useEffect(() => {
    trackViewPlans();
  }, []);

  // Rastrear quando usuário clica para assinar
  const handleSelectPlan = (planName: string, price: number) => {
    trackInitiateCheckout(planName, price);
    navigate('/app/subscription', { state: { plan: planName } });
  };

  return (
    <div>
      {/* Plano Start */}
      <button onClick={() => handleSelectPlan('Start', 29.90)}>
        Assinar Plano Start
      </button>

      {/* Plano Pro */}
      <button onClick={() => handleSelectPlan('Pro', 79.90)}>
        Assinar Plano Pro
      </button>
    </div>
  );
};
```

### 4. Página de Assinatura (src/pages/SubscriptionPage.tsx)

```typescript
import { trackAddPaymentInfo, trackSubscribe } from '@/utils/analytics';

const SubscriptionPage = () => {
  // Rastrear quando usuário adiciona cartão
  const handlePaymentInfoAdded = () => {
    trackAddPaymentInfo(selectedPlan);
  };

  // Rastrear quando assinatura é completada
  const handleSubscriptionSuccess = (subscriptionId: string) => {
    const planPrices = {
      'Start': 29.90,
      'Pro': 79.90,
      'Super Plus': 149.90
    };

    trackSubscribe(
      selectedPlan,
      planPrices[selectedPlan],
      subscriptionId
    );

    navigate('/app/subscription/success');
  };

  return (
    <div>
      {/* Formulário de pagamento */}
      <CardElement onChange={handlePaymentInfoAdded} />
      <button onClick={handleSubmit}>Confirmar Assinatura</button>
    </div>
  );
};
```

### 5. Setup do Profissional (src/components/ProfessionalSetup.tsx)

```typescript
import { trackEngagement } from '@/utils/analytics';

const ProfessionalSetup = () => {
  // Rastrear quando usuário adiciona primeiro serviço
  const handleFirstServiceAdded = () => {
    trackEngagement.firstServiceAdded();
  };

  // Rastrear quando completa onboarding
  const handleOnboardingComplete = () => {
    trackEngagement.onboardingCompleted();
    navigate('/app/dashboard');
  };

  return (
    <div>
      {/* Formulário de setup */}
    </div>
  );
};
```

### 6. Conexão WhatsApp (src/components/WhatsAppConfig.jsx)

```typescript
import { trackEngagement } from '@/utils/analytics';

const WhatsAppConfig = () => {
  // Rastrear quando WhatsApp é conectado
  const handleWhatsAppConnected = () => {
    trackEngagement.whatsappConnected();
  };

  return (
    <div>
      {/* Interface de conexão */}
      <button onClick={handleConnect}>Conectar WhatsApp</button>
    </div>
  );
};
```

### 7. Criação de Agendamento (src/components/NewAppointmentPage.tsx)

```typescript
import { trackEngagement } from '@/utils/analytics';

const NewAppointmentPage = () => {
  const [isFirstAppointment, setIsFirstAppointment] = useState(false);

  // Rastrear primeiro agendamento
  const handleAppointmentCreated = async () => {
    // Verificar se é o primeiro agendamento do usuário
    const { count } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', userId);

    if (count === 1) {
      trackEngagement.firstAppointmentCreated();
    }
  };

  return (
    <div>
      {/* Formulário de agendamento */}
    </div>
  );
};
```

---

## 🧪 PASSO 3: Testar Implementação

### Teste do Meta Pixel

1. Instale a extensão "Meta Pixel Helper" no Chrome:
   https://chrome.google.com/webstore/detail/meta-pixel-helper/

2. Acesse sua aplicação

3. Clique no ícone da extensão

4. Verifique se os eventos estão sendo disparados:
   - ✅ PageView ao carregar páginas
   - ✅ Lead ao iniciar cadastro
   - ✅ CompleteRegistration ao completar cadastro
   - ✅ ViewContent ao ver planos
   - ✅ Subscribe ao assinar

### Teste do Google Ads

1. Instale a extensão "Google Tag Assistant":
   https://chrome.google.com/webstore/detail/tag-assistant-legacy-by-g/

2. Acesse sua aplicação

3. Clique no ícone da extensão

4. Clique em "Enable" e recarregue a página

5. Verifique se as tags estão funcionando

### Teste via Console do Navegador

```javascript
// Verificar se Meta Pixel está carregado
console.log('Meta Pixel:', typeof fbq === 'function' ? '✅ Carregado' : '❌ Não carregado');

// Verificar se Google Ads está carregado
console.log('Google Ads:', typeof gtag === 'function' ? '✅ Carregado' : '❌ Não carregado');

// Testar evento manualmente
fbq('track', 'Lead', { content_name: 'Test' });
gtag('event', 'conversion', { send_to: 'AW-XXXXX/XXXXX' });
```

---

## 📊 PASSO 4: Configurar Conversões no Google Ads

### Criar Ação de Conversão

1. Acesse Google Ads: https://ads.google.com
2. Vá em "Ferramentas e Configurações" → "Conversões"
3. Clique em "+ Nova ação de conversão"
4. Escolha "Site"
5. Configure:

**Conversão 1: Cadastro Completo**
```
Nome: Cadastro Completo
Categoria: Cadastro
Valor: Não usar valor
Contagem: Uma
Janela de conversão: 30 dias
Janela de conversão de visualização: 1 dia
Modelo de atribuição: Baseado em dados
```

**Conversão 2: Assinatura Paga**
```
Nome: Assinatura Paga
Categoria: Compra
Valor: Usar valores diferentes para cada conversão
Contagem: Todas
Janela de conversão: 90 dias
Janela de conversão de visualização: 1 dia
Modelo de atribuição: Baseado em dados
```

6. Copie o "Label de conversão" (ex: `AW-123456789/AbC-DEFG_hijKLMN`)

7. Adicione no arquivo `src/utils/googleAds.ts`:

```typescript
const CONVERSION_LABELS = {
  SIGNUP: 'AW-123456789/AbC-DEFG_hijKLMN', // ⚠️ Substituir pelo label real
  SUBSCRIPTION: 'AW-123456789/XyZ-HIJK_lmnOPQ' // ⚠️ Substituir pelo label real
};
```

---

## 🎯 PASSO 5: Configurar Eventos no Meta

### Configurar Eventos Customizados

1. Acesse Events Manager: https://business.facebook.com/events_manager
2. Selecione seu Pixel
3. Vá em "Configurações" → "Eventos Customizados"
4. Crie os seguintes eventos:

**Evento 1: Onboarding Completo**
```
Nome: OnboardingCompleted
Descrição: Usuário completou o setup inicial
Categoria: Outro
```

**Evento 2: Primeiro Agendamento**
```
Nome: FirstAppointmentCreated
Descrição: Usuário criou seu primeiro agendamento
Categoria: Outro
```

**Evento 3: WhatsApp Conectado**
```
Nome: WhatsAppConnected
Descrição: Usuário conectou WhatsApp
Categoria: Outro
```

---

## 📈 PASSO 6: Criar Públicos Personalizados

### No Meta Ads

1. Vá em "Públicos" no Business Manager
2. Clique em "Criar Público" → "Público Personalizado"
3. Escolha "Site"

**Público 1: Visitantes do Site (30 dias)**
```
Nome: Visitantes - Últimos 30 dias
Regra: Todas as pessoas que visitaram seu site
Período: 30 dias
```

**Público 2: Visitantes da Página de Planos**
```
Nome: Visitantes - Página de Planos
Regra: URL contém "/plans"
Período: 7 dias
```

**Público 3: Cadastros Não Convertidos**
```
Nome: Cadastros - Não Assinaram
Regra: 
  - Evento: CompleteRegistration
  - E NÃO Evento: Subscribe
Período: 14 dias
```

**Público 4: Público Semelhante (Lookalike)**
```
Nome: Lookalike 1% - Assinantes
Fonte: Evento Subscribe (últimos 90 dias)
Localização: Brasil
Tamanho: 1% (mais similar)
```

### No Google Ads

1. Vá em "Ferramentas e Configurações" → "Gerenciador de público"
2. Clique em "+ Público"

**Público 1: Visitantes do Site**
```
Nome: Visitantes - Últimos 30 dias
Tipo: Visitantes do site
Regra: Todas as páginas
Duração: 30 dias
```

**Público 2: Remarketing de Conversores**
```
Nome: Usuários que Assinaram
Tipo: Visitantes do site
Regra: URL contém "/subscription/success"
Duração: 540 dias (máximo)
```

---

## ✅ CHECKLIST DE IMPLEMENTAÇÃO

### Configuração Inicial
- [ ] Meta Pixel instalado no index.html
- [ ] Google Tag Manager instalado no index.html
- [ ] Arquivos de tracking criados (metaPixel.ts, googleAds.ts, analytics.ts)
- [ ] Extensões de teste instaladas no navegador

### Implementação de Eventos
- [ ] PageView na Landing Page
- [ ] Lead ao iniciar cadastro
- [ ] CompleteRegistration ao completar cadastro
- [ ] ViewContent na página de planos
- [ ] InitiateCheckout ao selecionar plano
- [ ] AddPaymentInfo ao adicionar cartão
- [ ] Subscribe ao completar assinatura
- [ ] Eventos customizados de engajamento

### Configuração nas Plataformas
- [ ] Conversões criadas no Google Ads
- [ ] Labels de conversão adicionados no código
- [ ] Eventos customizados criados no Meta
- [ ] Públicos personalizados criados
- [ ] Públicos semelhantes (Lookalike) criados

### Testes
- [ ] Meta Pixel Helper mostra eventos
- [ ] Google Tag Assistant mostra tags
- [ ] Eventos aparecem no Events Manager
- [ ] Conversões aparecem no Google Ads
- [ ] Console não mostra erros

---

## 🚨 TROUBLESHOOTING

### Meta Pixel não está disparando

**Problema**: Extensão Meta Pixel Helper não detecta o pixel

**Soluções**:
1. Verificar se o Pixel ID está correto no index.html
2. Limpar cache do navegador
3. Verificar se não há bloqueadores de anúncios ativos
4. Testar em modo anônimo
5. Verificar console por erros JavaScript

### Google Ads não rastreia conversões

**Problema**: Conversões não aparecem no Google Ads

**Soluções**:
1. Verificar se o Conversion Label está correto
2. Aguardar até 24h (pode haver delay)
3. Verificar se a conversão está ativa
4. Testar com Google Tag Assistant
5. Verificar se gtag está carregado: `typeof gtag === 'function'`

### Eventos duplicados

**Problema**: Mesmo evento sendo rastreado múltiplas vezes

**Soluções**:
1. Verificar se não há múltiplos pixels instalados
2. Remover chamadas duplicadas de trackEvent
3. Usar useEffect com array de dependências vazio
4. Verificar se componente não está re-renderizando

---

## 📞 SUPORTE

**Meta Ads**:
- Suporte: https://business.facebook.com/business/help
- Telefone: 0800-878-0047

**Google Ads**:
- Suporte: https://support.google.com/google-ads
- Telefone: 0800-727-4080

---

**Última atualização**: Março 2026
**Versão**: 1.0
