# Rebranding: Agenda Livre → Você Agenda

## Data da Mudança

22 de fevereiro de 2026

## Resumo

Substituição completa da marca "Agenda Livre" por "Você Agenda" em toda a aplicação, incluindo logos, textos, metadados e configurações.

## Mudanças Implementadas

### 1. Logos e Ícones

**Novos Arquivos**:
- ✅ `/public/Logo_VoceAgenda.svg` - Logo principal
- ✅ `/public/Fivicon_VoceAgenda.svg` - Favicon

**Substituições**:
- Todas as referências a `/logo.svg` → `/Logo_VoceAgenda.svg`
- Todas as referências a `/favicon.svg` → `/Fivicon_VoceAgenda.svg`

### 2. Componente de Logo

**Arquivo**: `src/components/ui/LogoAgendaLivre.jsx`

**Antes**:
```jsx
<div className="logo-container">
  <div className="logo-icon">
    <svg>...</svg>
  </div>
  <div className="logo-text">
    <span className="logo-agenda">Agenda</span>
    <span className="logo-livre">Livre</span>
  </div>
</div>
```

**Depois**:
```jsx
<div className="logo-container">
  <img src="/Logo_VoceAgenda.svg" alt="Você Agenda" className="h-12 w-auto" />
</div>
```

### 3. Metadados HTML (index.html)

**Mudanças**:
- `<title>`: "Agenda Livre" → "Você Agenda"
- Meta tags (description, keywords, author)
- Open Graph tags (og:title, og:url)
- Twitter Card tags
- Apple PWA meta tags
- Favicon references

**URLs Atualizadas**:
- `https://agendalivre.com.br` → `https://voceagenda.com.br`

### 4. Manifest PWA (public/manifest.json)

**Mudanças**:
- `name`: "Você Agenda - O jeito inteligente de agendar"
- `short_name`: "Você Agenda"
- Ícone principal: `/Fivicon_VoceAgenda.svg`
- Protocol handler: `web+agendalivre` (mantido para compatibilidade)

### 5. Arquivos de Código Fonte

**Substituições Globais**:
- Todos os arquivos `.tsx`, `.ts`, `.jsx`, `.js` em `src/`
- Todos os textos "Agenda Livre" → "Você Agenda"

**Arquivos Principais Afetados**:
- `src/pages/Auth.tsx` - Tela de login
- `src/components/AppSidebarNew.tsx` - Sidebar
- `src/components/InstitutionalLayout.tsx` - Layout institucional
- `src/components/LandingPage.tsx` - Landing page
- `src/components/ProfessionalSetup.tsx` - Setup inicial
- `src/components/PWAInstallPrompt.tsx` - Prompt de instalação
- `src/components/ScheduleModule.tsx` - Módulo de agendamento
- `src/components/subscription/*.tsx` - Páginas de assinatura
- `src/pages/*.tsx` - Todas as páginas
- `src/utils/whatsappService.ts` - Serviço WhatsApp
- `src/utils/emailService.ts` - Serviço de email

### 6. Arquivos HTML Públicos

**Arquivos Atualizados**:
- `public/offline.html`
- `public/clear-cache.html`
- `public/emergency-fix.html`
- `debug_toggle_state.html`
- `test_toggle_fix.html`

### 7. Service Workers

**Arquivos Atualizados**:
- `public/sw-simple.js` - Cache name atualizado
- Comentários atualizados

## Arquivos Modificados

### Componentes React/TypeScript (src/)
```
src/components/ui/LogoAgendaLivre.jsx
src/pages/Auth.tsx
src/components/AppSidebarNew.tsx
src/components/InstitutionalLayout.tsx
src/components/LandingPage.tsx
src/components/ProfessionalSetup.tsx
src/components/PWAInstallPrompt.tsx
src/components/ScheduleModule.tsx
src/components/admin/SystemSettings.tsx
src/components/subscription/StripeElementsCheckout.tsx
src/components/subscription/CustomCheckout.tsx
src/components/public/DefaultProfessional.tsx
src/pages/AlternativeDashboardPage.tsx
src/pages/BlogPage.tsx
src/pages/CareersPage.tsx
src/pages/IntegrationsPage.tsx
src/pages/NewsPage.tsx
src/pages/PlansPage.tsx
src/pages/RoadmapPage.tsx
src/pages/SubscriptionSuccessPage.tsx
src/pages/TutorialsPage.tsx
src/pages/app/subscription/success.tsx
src/utils/whatsappService.ts
src/utils/emailService.ts
```

### Arquivos de Configuração
```
index.html
public/manifest.json
public/sw-simple.js
```

### Arquivos HTML Públicos
```
public/offline.html
public/clear-cache.html
public/emergency-fix.html
debug_toggle_state.html
test_toggle_fix.html
```

## Script de Substituição

Criado script `replace-brand-name.sh` para automatizar substituições futuras:

```bash
#!/bin/bash
# Substitui "Agenda Livre" por "Você Agenda" em todos os arquivos
find src -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) -exec sed -i 's/Agenda Livre/Você Agenda/g' {} +
find public -type f -name "*.html" -exec sed -i 's/Agenda Livre/Você Agenda/g' {} +
find . -maxdepth 1 -type f -name "*.html" -exec sed -i 's/Agenda Livre/Você Agenda/g' {} +
sed -i 's/Agenda Livre/Você Agenda/g' public/manifest.json
find src -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) -exec sed -i 's|/logo\.svg|/Logo_VoceAgenda.svg|g' {} +
sed -i 's|/favicon\.svg|/Fivicon_VoceAgenda.svg|g' index.html
```

## Build e Validação

✅ **Build concluído com sucesso**
- Comando: `npm run build`
- Sem erros de compilação
- Sem warnings críticos
- Todos os assets gerados corretamente

## Checklist de Verificação

- [x] Logo principal substituída
- [x] Favicon substituído
- [x] Título da página atualizado
- [x] Meta tags atualizadas
- [x] Open Graph tags atualizadas
- [x] Twitter Card tags atualizadas
- [x] Manifest PWA atualizado
- [x] Componente de logo atualizado
- [x] Textos em componentes React atualizados
- [x] Textos em páginas atualizados
- [x] Textos em serviços (WhatsApp, Email) atualizados
- [x] Arquivos HTML públicos atualizados
- [x] Service workers atualizados
- [x] Build validado

## Áreas que Requerem Atenção Manual

### 1. Banco de Dados
- Verificar se há registros com "Agenda Livre" em:
  - Tabela `system_settings` (campo `site_name`)
  - Tabela `email_templates`
  - Tabela `whatsapp_templates`

### 2. Configurações de Email
- Atualizar remetente: `agendamentos@agendalivre.com.br` → `agendamentos@voceagenda.com.br`
- Atualizar nome do remetente nos templates

### 3. Domínio e DNS
- Configurar novo domínio: `voceagenda.com.br`
- Manter redirecionamento de `agendalivre.com.br` → `voceagenda.com.br`

### 4. Integrações Externas
- Atualizar webhooks do Stripe
- Atualizar webhooks do Mercado Pago
- Atualizar configurações do n8n
- Atualizar configurações da Evolution API

### 5. Redes Sociais e Marketing
- Atualizar perfis nas redes sociais
- Atualizar materiais de marketing
- Atualizar documentação externa

## Próximos Passos

1. **Testar em Ambiente de Staging**:
   - Verificar todas as páginas
   - Testar fluxo de login/cadastro
   - Testar agendamentos
   - Testar notificações WhatsApp
   - Testar emails

2. **Atualizar Banco de Dados**:
   ```sql
   UPDATE system_settings SET site_name = 'Você Agenda' WHERE site_name = 'Agenda Livre';
   ```

3. **Configurar Novo Domínio**:
   - Registrar `voceagenda.com.br`
   - Configurar DNS
   - Configurar SSL
   - Configurar redirecionamento

4. **Deploy em Produção**:
   - Fazer backup completo
   - Deploy do novo código
   - Verificar funcionamento
   - Monitorar logs

5. **Comunicação**:
   - Avisar usuários sobre mudança de marca
   - Atualizar documentação
   - Atualizar materiais de suporte

## Rollback Plan

Se necessário reverter:

```bash
# Reverter mudanças no código
git revert <commit-hash>

# Ou restaurar backup
git checkout <branch-anterior>

# Rebuild
npm run build
```

## Conclusão

Rebranding completo de "Agenda Livre" para "Você Agenda" implementado com sucesso. Todos os arquivos de código, configurações e assets foram atualizados. Build validado e funcionando corretamente.

**Status**: ✅ Concluído e pronto para deploy
