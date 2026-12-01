# 🔐 Configurar Domínio Customizado para OAuth Google

## 📋 Problema

Ao fazer login com Google, aparece o domínio do Supabase (`dxurcwpunwrzispdckdh.supabase.co`) em vez do domínio real da aplicação (`voceagenda.app`).

## ✅ Solução

### PASSO 1: Configurar Site URL no Supabase

1. Acesse o Dashboard do Supabase: https://supabase.com/dashboard
2. Selecione seu projeto: `dxurcwpunwrzispdckdh`
3. Vá em **Settings** (Configurações) → **Authentication** (Autenticação)
4. Na seção **URL Configuration**, configure:

```
Site URL: https://voceagenda.app
Redirect URLs: 
  - https://voceagenda.app/**
  - https://voceagenda.app/login/callback
  - https://voceagenda.app/auth/callback
```

5. Clique em **Save** (Salvar)

---

### PASSO 2: Atualizar Credenciais OAuth no Google Cloud Console

1. Acesse: https://console.cloud.google.com/apis/credentials
2. Selecione o projeto da aplicação
3. Clique nas credenciais OAuth 2.0 que você está usando
4. Na seção **Authorized JavaScript origins** (Origens JavaScript autorizadas):

```
Adicionar:
- https://voceagenda.app
```

5. Na seção **Authorized redirect URIs** (URIs de redirecionamento autorizados):

```
Adicionar:
- https://voceagenda.app/login/callback
- https://voceagenda.app/auth/callback

Remover (se existir):
- https://dxurcwpunwrzispdckdh.supabase.co/auth/v1/callback
```

6. Clique em **Save** (Salvar)

---

### PASSO 3: Verificar Variáveis de Ambiente

Verifique se o arquivo `.env` está configurado corretamente:

```bash
# URL da aplicação (seu domínio real)
VITE_SUPABASE_URL=https://dxurcwpunwrzispdckdh.supabase.co
VITE_APP_URL=https://voceagenda.app

# Supabase
VITE_SUPABASE_ANON_KEY=sua_chave_aqui
```

---

### PASSO 4: Atualizar Configuração do Supabase Client

Verifique o arquivo de configuração do Supabase (geralmente `src/lib/supabase.ts` ou similar):

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Usar o domínio real da aplicação
    redirectTo: `${window.location.origin}/login/callback`,
    // Configurações adicionais
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});
```

---

### PASSO 5: Configurar CORS no Supabase (se necessário)

Se ainda houver problemas, configure o CORS:

1. No Dashboard do Supabase
2. Vá em **Settings** → **API**
3. Na seção **CORS**, adicione:

```
https://voceagenda.app
```

---

### PASSO 6: Limpar Cache e Testar

```bash
# Limpar cache do navegador
# Ou usar modo anônimo

# Rebuild da aplicação
npm run build

# Reiniciar PM2
pm2 restart agenda_livre
```

---

## 🎯 Configuração Completa do Google OAuth

### No Google Cloud Console

**Tela de consentimento OAuth**:
1. Acesse: https://console.cloud.google.com/apis/credentials/consent
2. Configure:

```
Nome do aplicativo: Você Agenda
E-mail de suporte do usuário: seu@email.com
Logotipo do aplicativo: (opcional) URL da logo
Domínio do aplicativo: voceagenda.app
Links autorizados:
  - Página inicial: https://voceagenda.app
  - Política de Privacidade: https://voceagenda.app/privacy
  - Termos de Serviço: https://voceagenda.app/terms
```

**Credenciais OAuth 2.0**:
```
Origens JavaScript autorizadas:
  - https://voceagenda.app
  - http://localhost:5173 (para desenvolvimento)

URIs de redirecionamento autorizados:
  - https://voceagenda.app/login/callback
  - https://voceagenda.app/auth/callback
  - http://localhost:5173/login/callback (para desenvolvimento)
```

---

## 🔍 Verificação

Após configurar, ao fazer login com Google, você deve ver:

```
Escolha uma conta

Prosseguir para voceagenda.app  ✅ (em vez de dxurcwpunwrzispdckdh.supabase.co)

Você está fazendo login novamente no voceagenda.app  ✅
```

---

## 🚨 Troubleshooting

### Erro: "redirect_uri_mismatch"

**Causa**: URI de redirecionamento não está configurado no Google Cloud Console

**Solução**:
1. Copie a URL exata do erro
2. Adicione no Google Cloud Console em "URIs de redirecionamento autorizados"
3. Aguarde 5 minutos para propagar

### Ainda aparece domínio do Supabase

**Causa**: Cache do navegador ou configuração não propagada

**Solução**:
1. Limpar cache do navegador
2. Testar em modo anônimo
3. Aguardar 5-10 minutos
4. Verificar se salvou as configurações no Supabase Dashboard

### Erro: "Access blocked: This app's request is invalid"

**Causa**: Tela de consentimento OAuth não está configurada

**Solução**:
1. Configurar tela de consentimento no Google Cloud Console
2. Adicionar domínio autorizado
3. Publicar o app (ou deixar em teste com usuários específicos)

---

## 📝 Checklist

- [ ] Site URL configurado no Supabase: `https://voceagenda.app`
- [ ] Redirect URLs configurados no Supabase
- [ ] Origens JavaScript autorizadas no Google Cloud Console
- [ ] URIs de redirecionamento configurados no Google Cloud Console
- [ ] Tela de consentimento OAuth configurada
- [ ] Domínio `voceagenda.app` adicionado nos links autorizados
- [ ] Cache do navegador limpo
- [ ] Testado em modo anônimo
- [ ] Build e restart da aplicação

---

## 💡 Dica Extra: Domínio Customizado Completo (Plano Pro)

Se você atualizar para o plano Pro do Supabase no futuro, poderá usar um domínio completamente customizado:

```
Em vez de: dxurcwpunwrzispdckdh.supabase.co
Usar: api.voceagenda.app
```

Mas isso não é necessário para resolver o problema do OAuth. A configuração acima funciona perfeitamente no plano Free!

---

**Última atualização**: Março 2026
