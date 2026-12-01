# ⚙️ Configurações Opcionais do Cloudflare

**Domínio**: voceagenda.app
**Data**: 22 de fevereiro de 2026
**Tempo Total**: ~20 minutos

---

## 📋 Índice

1. [SSL/TLS - Configurações Adicionais](#1-ssltls---configurações-adicionais) (5 min)
2. [Security Settings](#2-security-settings) (5 min)
3. [Speed & Performance](#3-speed--performance) (5 min)
4. [Notificações](#4-notificações) (5 min)

---

## 1. SSL/TLS - Configurações Adicionais

**Tempo**: 5 minutos
**Caminho**: Dashboard Cloudflare > `SSL/TLS` > `Edge Certificates`

### 1.1. Always Use HTTPS

**O que faz**: Força HTTPS em todas as requisições

**Como ativar**:
1. Scroll até "Always Use HTTPS"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Garante que nenhuma conexão HTTP seja permitida

✅ **Status**: Recomendado

---

### 1.2. TLS 1.3

**O que faz**: Usa a versão mais recente e segura do TLS

**Como ativar**:
1. Scroll até "TLS 1.3"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Melhor performance e segurança

✅ **Status**: Recomendado

---

### 1.3. Automatic HTTPS Rewrites

**O que faz**: Reescreve automaticamente URLs HTTP para HTTPS no conteúdo

**Como ativar**:
1. Scroll até "Automatic HTTPS Rewrites"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Evita mixed content warnings

✅ **Status**: Recomendado

---

### 1.4. Minimum TLS Version

**O que faz**: Bloqueia versões antigas e inseguras do TLS

**Como configurar**:
1. Scroll até "Minimum TLS Version"
2. Dropdown: Selecionar "TLS 1.2"
3. Salvar

**Benefício**: Bloqueia TLS 1.0 e 1.1 (inseguros)

✅ **Status**: Recomendado

---

### 1.5. Opportunistic Encryption

**O que faz**: Permite criptografia oportunística

**Como ativar**:
1. Scroll até "Opportunistic Encryption"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Melhora performance com HTTP/2

✅ **Status**: Recomendado

---

## 2. Security Settings

**Tempo**: 5 minutos
**Caminho**: Dashboard Cloudflare > `Security` > `Settings`

### 2.1. Security Level

**O que faz**: Ajusta sensibilidade do firewall

**Como configurar**:
1. Encontrar "Security Level"
2. Selecionar: **Medium** (recomendado)
   - Essentials: Muito permissivo
   - Low: Permissivo
   - Medium: Equilíbrio ✅
   - High: Restritivo
   - I'm Under Attack: Muito restritivo
3. Salvar

**Benefício**: Bom equilíbrio entre segurança e usabilidade

✅ **Status**: Recomendado (Medium)

---

### 2.2. Bot Fight Mode

**O que faz**: Bloqueia bots maliciosos automaticamente

**Como ativar**:
1. Scroll até "Bot Fight Mode"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Proteção contra scraping, spam, ataques automatizados

✅ **Status**: Recomendado (Gratuito no plano Free)

---

### 2.3. Challenge Passage

**O que faz**: Define quanto tempo um usuário que passou no desafio não precisa fazer novamente

**Como configurar**:
1. Scroll até "Challenge Passage"
2. Dropdown: Selecionar "30 minutes"
3. Salvar

**Benefício**: Melhor experiência para usuários legítimos

✅ **Status**: Recomendado (30 minutes)

---

### 2.4. Browser Integrity Check

**O que faz**: Verifica se o navegador é legítimo

**Como ativar**:
1. Scroll até "Browser Integrity Check"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Bloqueia navegadores modificados/maliciosos

✅ **Status**: Recomendado

---

### 2.5. Privacy Pass Support

**O que faz**: Suporta tokens de privacidade

**Como ativar**:
1. Scroll até "Privacy Pass Support"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Melhor experiência para usuários legítimos

✅ **Status**: Recomendado

---

## 3. Speed & Performance

**Tempo**: 5 minutos
**Caminho**: Dashboard Cloudflare > `Speed` > `Optimization`

### 3.1. Auto Minify

**O que faz**: Minifica automaticamente JS, CSS e HTML

**Como ativar**:
1. Scroll até "Auto Minify"
2. Marcar checkboxes:
   - ✅ JavaScript
   - ✅ CSS
   - ✅ HTML
3. Salvar

**Benefício**: Reduz tamanho dos arquivos, site mais rápido

✅ **Status**: Recomendado

---

### 3.2. Brotli

**O que faz**: Compressão Brotli (melhor que Gzip)

**Como ativar**:
1. Scroll até "Brotli"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Compressão mais eficiente, site mais rápido

✅ **Status**: Recomendado

---

### 3.3. Rocket Loader

**O que faz**: Carrega JavaScript de forma assíncrona

**Como configurar**:
1. Scroll até "Rocket Loader"
2. Toggle: **OFF** (manter desativado)

**Benefício**: Pode melhorar performance, mas pode causar problemas com React

❌ **Status**: NÃO recomendado para React/SPA

---

### 3.4. Mirage

**O que faz**: Otimiza imagens automaticamente

**Como ativar**:
1. Scroll até "Mirage"
2. Toggle: OFF → ON
3. Aguardar confirmação

**Benefício**: Imagens otimizadas, site mais rápido

✅ **Status**: Recomendado

---

### 3.5. Polish

**O que faz**: Comprime imagens

**Como configurar**:
1. Scroll até "Polish"
2. Selecionar: **Lossless** (sem perda de qualidade)
   - Off: Desativado
   - Lossless: Sem perda ✅
   - Lossy: Com perda (mais compressão)
3. Salvar

**Benefício**: Imagens menores, site mais rápido

✅ **Status**: Recomendado (Lossless)

---

## 4. Notificações

**Tempo**: 5 minutos
**Caminho**: Dashboard Cloudflare > `Notifications`

### 4.1. Configurar Alertas

**Como configurar**:

1. Click em "Add" ou "Create"
2. Selecionar tipo de notificação:

#### DDoS Attacks
- **Tipo**: DDoS Attack Alerter
- **Ação**: Enviar email
- **Email**: seu-email@exemplo.com
- **Salvar**

#### Firewall Events
- **Tipo**: Firewall Events
- **Ação**: Enviar email
- **Threshold**: 100 eventos/hora
- **Email**: seu-email@exemplo.com
- **Salvar**

#### SSL/TLS Certificate Expiration
- **Tipo**: SSL/TLS Certificate Expiration
- **Ação**: Enviar email
- **Dias antes**: 30 dias
- **Email**: seu-email@exemplo.com
- **Salvar**

#### High Error Rates
- **Tipo**: Origin Error Rate Alert
- **Ação**: Enviar email
- **Threshold**: 5% de erros
- **Email**: seu-email@exemplo.com
- **Salvar**

**Benefício**: Ser notificado de problemas imediatamente

✅ **Status**: Recomendado

---

## 📊 Checklist de Configuração

### SSL/TLS - Edge Certificates

- [ ] Always Use HTTPS: ON
- [ ] TLS 1.3: ON
- [ ] Automatic HTTPS Rewrites: ON
- [ ] Minimum TLS Version: 1.2
- [ ] Opportunistic Encryption: ON

### Security - Settings

- [ ] Security Level: Medium
- [ ] Bot Fight Mode: ON
- [ ] Challenge Passage: 30 minutes
- [ ] Browser Integrity Check: ON
- [ ] Privacy Pass Support: ON

### Speed - Optimization

- [ ] Auto Minify: JS, CSS, HTML (ON)
- [ ] Brotli: ON
- [ ] Rocket Loader: OFF (manter desativado)
- [ ] Mirage: ON
- [ ] Polish: Lossless

### Notificações

- [ ] DDoS Attacks: Configurado
- [ ] Firewall Events: Configurado
- [ ] SSL Certificate Expiration: Configurado
- [ ] High Error Rates: Configurado

---

## ✅ Validação

Após configurar tudo:

### Teste 1: SSL Labs

```
https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app
```

**Score esperado**: A+ ✅

### Teste 2: Security Headers

```
https://securityheaders.com/?q=voceagenda.app
```

**Score esperado**: A+ ✅ (após configurar Nginx)

### Teste 3: PageSpeed Insights

```
https://pagespeed.web.dev/analysis?url=https://voceagenda.app
```

**Score esperado**: 90+ ✅

### Teste 4: Site Funcional

1. Abrir: https://voceagenda.app
2. Testar login
3. Testar criar agendamento
4. Verificar console (F12) - sem erros

---

## 📈 Resultado Esperado

### Performance

| Métrica | Antes | Depois |
|---------|-------|--------|
| Tamanho JS | 100% | 70-80% |
| Tamanho CSS | 100% | 70-80% |
| Tamanho HTML | 100% | 80-90% |
| Tamanho Imagens | 100% | 60-80% |
| Tempo de Carregamento | - | -20% |

### Segurança

| Teste | Score |
|-------|-------|
| SSL Labs | A+ ✅ |
| Security Headers | A+ ✅ |
| Mozilla Observatory | A+ ✅ |
| Bot Protection | Ativo ✅ |

---

## ⚠️ Avisos Importantes

### Rocket Loader

❌ **NÃO ATIVE** Rocket Loader para aplicações React/SPA
- Pode causar problemas com JavaScript
- Pode quebrar funcionalidades
- Não é necessário para React (já otimizado)

### Auto Minify

✅ **SEGURO** para ativar
- Cloudflare minifica no edge
- Não afeta código original
- Pode desativar se causar problemas

### Polish

✅ **SEGURO** no modo Lossless
- Sem perda de qualidade
- Compressão conservadora
- Pode usar Lossy se aceitar perda mínima

### Bot Fight Mode

✅ **SEGURO** para ativar
- Gratuito no plano Free
- Não afeta usuários legítimos
- Bloqueia apenas bots maliciosos conhecidos

---

## 🔄 Monitoramento

Após configurar, monitore por 24-48 horas:

### Diariamente

- [ ] Verificar Analytics > Traffic
- [ ] Verificar Analytics > Security
- [ ] Verificar taxa de erro
- [ ] Verificar feedback de usuários

### Semanalmente

- [ ] Revisar Firewall Events
- [ ] Verificar logs do servidor
- [ ] Testar performance (PageSpeed)
- [ ] Atualizar dependências

### Mensalmente

- [ ] Revisar configurações
- [ ] Testar SSL Labs
- [ ] Testar Security Headers
- [ ] Auditoria de segurança

---

## 📚 Recursos Adicionais

### Documentação

- **Cloudflare SSL/TLS**: https://developers.cloudflare.com/ssl/
- **Cloudflare Security**: https://developers.cloudflare.com/security/
- **Cloudflare Speed**: https://developers.cloudflare.com/speed/

### Ferramentas

- **SSL Labs**: https://www.ssllabs.com/ssltest/
- **Security Headers**: https://securityheaders.com
- **PageSpeed**: https://pagespeed.web.dev
- **GTmetrix**: https://gtmetrix.com

---

## 🎉 Resumo

**Configurações Totais**: 15
**Tempo Total**: ~20 minutos
**Benefícios**:
- ✅ Segurança melhorada
- ✅ Performance otimizada
- ✅ Monitoramento ativo
- ✅ Proteção contra bots
- ✅ TLS mais seguro

**Próximo Passo**: Configurar Security Headers no Nginx (ver `GUIA_RAPIDO_SECURITY_HEADERS.md`)

---

**Criado em**: 22/02/2026
**Status**: 📋 Pronto para execução
**Complexidade**: Baixa
**Risco**: Baixo

