# 📸 Guia Visual - Configurar URLs no Supabase

## 🎯 Onde Você Está Agora

Você está em: **Authentication** → **Sign In / Providers**

## ⬇️ Próximo Passo

No menu lateral esquerdo, role para baixo e clique em:

```
CONFIGURATION
  ├── Policies
  ├── Sign In / Providers  ← (você está aqui)
  ├── OAuth Server
  ├── Sessions
  ├── Rate Limits
  ├── Multi-Factor
  └── URL Configuration  ← ⭐ CLIQUE AQUI!
```

---

## 📝 O Que Preencher na Tela "URL Configuration"

Quando você clicar em **URL Configuration**, verá 2 campos principais:

### 1️⃣ Site URL
```
Campo: Site URL
Valor: https://voceagenda.app
```

### 2️⃣ Redirect URLs
```
Campo: Redirect URLs
Valor: (adicione estas 3 linhas, uma por linha)

https://voceagenda.app/**
https://voceagenda.app/login/callback
https://voceagenda.app/auth/callback
```

**IMPORTANTE**: Cada URL deve estar em uma linha separada!

---

## 🖼️ Como Deve Ficar

```
┌─────────────────────────────────────────────────┐
│ URL Configuration                               │
├─────────────────────────────────────────────────┤
│                                                 │
│ Site URL                                        │
│ ┌─────────────────────────────────────────────┐ │
│ │ https://voceagenda.app                      │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│ Redirect URLs                                   │
│ ┌─────────────────────────────────────────────┐ │
│ │ https://voceagenda.app/**                   │ │
│ │ https://voceagenda.app/login/callback       │ │
│ │ https://voceagenda.app/auth/callback        │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│                    [Save] ← Clique aqui         │
└─────────────────────────────────────────────────┘
```

---

## ✅ Checklist

- [ ] Cliquei em "URL Configuration" no menu lateral
- [ ] Preenchi "Site URL" com `https://voceagenda.app`
- [ ] Adicionei as 3 URLs em "Redirect URLs" (uma por linha)
- [ ] Cliquei em "Save" no final da página
- [ ] Aguardei a mensagem de confirmação "Settings saved"

---

## 🚨 Dicas Importantes

1. **Não adicione barra no final**: Use `https://voceagenda.app` e não `https://voceagenda.app/`

2. **Uma URL por linha**: No campo "Redirect URLs", pressione Enter após cada URL

3. **Mantenha o `/**`**: A primeira URL tem `/**` no final, isso é importante!

4. **Aguarde salvar**: Depois de clicar em "Save", aguarde a mensagem de confirmação

---

## ⏭️ Próximo Passo

Depois de salvar no Supabase, você precisa configurar o Google Cloud Console.

Siga o **PASSO 2** do arquivo `PASSOS_RAPIDOS_OAUTH_GOOGLE.md`

---

## 🆘 Precisa de Ajuda?

Se não encontrar "URL Configuration" no menu:
1. Role o menu lateral para baixo
2. Procure na seção "CONFIGURATION"
3. Está logo abaixo de "Multi-Factor"

Se ainda não encontrar, tente:
- Recarregar a página (F5)
- Fazer logout e login novamente no Supabase Dashboard
