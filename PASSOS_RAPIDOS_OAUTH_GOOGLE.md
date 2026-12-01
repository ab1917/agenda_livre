# ⚡ Passos Rápidos - Configurar OAuth Google

## ✅ O QUE JÁ FOI FEITO

- [x] Código atualizado em `src/supabaseClient.ts` para usar domínio real

## 🔧 O QUE VOCÊ PRECISA FAZER AGORA

### 1️⃣ SUPABASE DASHBOARD (5 minutos)

**Acesse**: https://supabase.com/dashboard/project/dxurcwpunwrzispdckdh/settings/auth

1. Na seção **URL Configuration**:
   - **Site URL**: `https://voceagenda.app`
   - **Redirect URLs**: Adicione estas 3 URLs:
     ```
     https://voceagenda.app/**
     https://voceagenda.app/login/callback
     https://voceagenda.app/auth/callback
     ```

2. Clique em **Save** no final da página

---

### 2️⃣ GOOGLE CLOUD CONSOLE (5 minutos)

**Acesse**: https://console.cloud.google.com/apis/credentials

1. Clique nas suas credenciais OAuth 2.0 (Client ID)

2. Em **Authorized JavaScript origins** (Origens JavaScript autorizadas):
   - Clique em **+ ADD URI**
   - Adicione: `https://voceagenda.app`

3. Em **Authorized redirect URIs** (URIs de redirecionamento autorizados):
   - Clique em **+ ADD URI**
   - Adicione estas 2 URLs:
     ```
     https://voceagenda.app/login/callback
     https://voceagenda.app/auth/callback
     ```

4. **IMPORTANTE**: Se existir alguma URL com `supabase.co`, você pode deixar (não precisa remover)

5. Clique em **SAVE** no final da página

---

### 3️⃣ TELA DE CONSENTIMENTO (Opcional mas Recomendado)

**Acesse**: https://console.cloud.google.com/apis/credentials/consent

1. Clique em **EDIT APP**

2. Na seção **App domain**:
   - **Application home page**: `https://voceagenda.app`
   - **Application privacy policy link**: `https://voceagenda.app/privacy`
   - **Application terms of service link**: `https://voceagenda.app/terms`

3. Em **Authorized domains**:
   - Adicione: `voceagenda.app`

4. Clique em **SAVE AND CONTINUE**

---

### 4️⃣ BUILD E DEPLOY (2 minutos)

```bash
# Fazer build da aplicação
npm run build

# Reiniciar PM2
pm2 restart agenda_livre

# Verificar se está rodando
pm2 status
```

---

### 5️⃣ TESTAR (1 minuto)

1. Abra o navegador em **modo anônimo** (para evitar cache)
2. Acesse: https://voceagenda.app/login
3. Clique em "Fazer Login com o Google"
4. Agora deve aparecer: **"Prosseguir para voceagenda.app"** ✅

---

## 🎯 RESULTADO ESPERADO

### ANTES (Problema):
```
Escolha uma conta
Prosseguir para dxurcwpunwrzispdckdh.supabase.co ❌
```

### DEPOIS (Correto):
```
Escolha uma conta
Prosseguir para voceagenda.app ✅
```

---

## 🚨 SE DER ERRO

### Erro: "redirect_uri_mismatch"

1. Copie a URL completa que aparece no erro
2. Adicione essa URL exata no Google Cloud Console
3. Aguarde 5 minutos
4. Tente novamente

### Ainda aparece domínio do Supabase

1. Limpe o cache do navegador (Ctrl+Shift+Del)
2. Teste em modo anônimo
3. Aguarde 5-10 minutos (propagação)
4. Verifique se salvou as configurações no Supabase e Google

### Erro: "Access blocked"

1. Verifique se o domínio `voceagenda.app` está em "Authorized domains"
2. Verifique se a tela de consentimento está configurada
3. Se o app estiver em "Testing", adicione seu e-mail como usuário de teste

---

## 📞 SUPORTE

Se precisar de ajuda:
- Supabase: https://supabase.com/dashboard/support
- Google Cloud: https://console.cloud.google.com/support

---

## ✅ CHECKLIST FINAL

- [ ] Site URL configurado no Supabase
- [ ] Redirect URLs configurados no Supabase (3 URLs)
- [ ] Origem JavaScript adicionada no Google Cloud Console
- [ ] URIs de redirecionamento adicionados no Google Cloud Console (2 URLs)
- [ ] Domínio adicionado na tela de consentimento
- [ ] Build feito (`npm run build`)
- [ ] PM2 reiniciado (`pm2 restart agenda_livre`)
- [ ] Testado em modo anônimo
- [ ] Aparece "voceagenda.app" no login ✅

---

**Tempo total estimado**: 15 minutos
**Dificuldade**: Fácil
**Custo**: R$ 0 (funciona no plano Free)
