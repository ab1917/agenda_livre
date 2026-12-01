# 🛡️ Medidas de Segurança Adicionais - Cloudflare

**Domínio**: voceagenda.app
**Data**: 22 de fevereiro de 2026

---

## ✅ Já Configurado

Você já tem estas proteções ativas:

- ✅ SSL/TLS modo Completo (Full)
- ✅ HSTS ativo (6 meses)
- ✅ Proxy Cloudflare ativo (proteção DDoS)
- ✅ Security headers básicos
- ✅ Page Rules (redirects)

---

## 🔒 Medidas de Segurança Recomendadas

### 1. SSL/TLS - Configurações Adicionais (5 minutos)

**Caminho**: `SSL/TLS` > `Edge Certificates`

#### Always Use HTTPS
- **Ativar**: Força HTTPS em todas as requisições
- **Benefício**: Garante que nenhuma conexão HTTP seja permitida
- **Como**: Toggle ON

#### TLS 1.3
- **Ativar**: Usa a versão mais recente e segura do TLS
- **Benefício**: Melhor performance e segurança
- **Como**: Toggle ON

#### Automatic HTTPS Rewrites
- **Ativar**: Reescreve automaticamente URLs HTTP para HTTPS no conteúdo
- **Benefício**: Evita mixed content warnings
- **Como**: Toggle ON

#### Minimum TLS Version
- **Configurar**: TLS 1.2 (ou superior)
- **Benefício**: Bloqueia versões antigas e inseguras (TLS 1.0, 1.1)
- **Como**: Dropdown > Selecionar "1.2"

#### Opportunistic Encryption
- **Ativar**: Permite criptografia oportunística
- **Benefício**: Melhora performance com HTTP/2
- **Como**: Toggle ON

---

### 2. Security Settings (3 minutos)

**Caminho**: `Security` > `Settings`

#### Security Level
- **Configurar**: Medium (ou High para mais proteção)
- **Benefício**: Ajusta sensibilidade do firewall
- **Recomendado**: Medium (bom equilíbrio)
- **Como**: Radio button > Medium

#### Bot Fight Mode
- **Ativar**: Bloqueia bots maliciosos automaticamente
- **Benefício**: Proteção contra scraping, spam, ataques automatizados
- **Gratuito**: Sim (plano Free)
- **Como**: Toggle ON

#### Challenge Passage
- **Configurar**: 30 minutes
- **Benefício**: Usuários que passam no desafio não precisam fazer novamente por 30 min
- **Como**: Dropdown > 30 minutes

#### Browser Integrity Check
- **Ativar**: Verifica se o navegador é legítimo
- **Benefício**: Bloqueia navegadores modificados/maliciosos
- **Como**: Toggle ON

#### Privacy Pass Support
- **Ativar**: Suporta tokens de privacidade
- **Benefício**: Melhor experiência para usuários legítimos
- **Como**: Toggle ON

---

### 3. Firewall Rules (10 minutos) - OPCIONAL

**Caminho**: `Security` > `WAF` > `Firewall Rules`

⚠️ **Nota**: Plano Free tem limite de regras. Priorize as mais importantes.

#### Rule 1: Rate Limiting (RECOMENDADO)
```
Nome: Rate Limiting API
Expressão: (http.request.uri.path contains "/api/")
Ação: Challenge (CAPTCHA)
```

**Benefício**: Protege contra abuso de API

**Como criar**:
1. Click "Create Firewall Rule"
2. Nome: "Rate Limiting API"
3. Field: URI Path
4. Operator: contains
5. Value: "/api/"
6. Action: Challenge
7. Save

#### Rule 2: Block Known Bad Bots
```
Nome: Block Bad Bots
Expressão: (cf.client.bot)
Ação: Block
```

**Benefício**: Bloqueia bots conhecidos como maliciosos

**Como criar**:
1. Click "Create Firewall Rule"
2. Nome: "Block Bad Bots"
3. Field: Known Bots
4. Operator: equals
5. Value: Bad Bots
6. Action: Block
7. Save

#### Rule 3: Geo-Blocking (OPCIONAL)
```
Nome: Allow Only Specific Countries
Expressão: (ip.geoip.country ne "BR" and ip.geoip.country ne "US" and ip.geoip.country ne "PT")
Ação: Challenge
```

**Benefício**: Restringe acesso a países específicos

**⚠️ Cuidado**: Pode bloquear usuários legítimos viajando

---

### 4. WAF (Web Application Firewall) - Plano Pro

**Caminho**: `Security` > `WAF`

⚠️ **Nota**: Disponível apenas em planos pagos (Pro, Business, Enterprise)

Se você tiver plano Pro:

#### Managed Rules
- **Ativar**: Cloudflare Managed Ruleset
- **Benefício**: Proteção contra OWASP Top 10, SQL injection, XSS, etc
- **Como**: Toggle ON

#### OWASP Core Ruleset
- **Ativar**: OWASP ModSecurity Core Rule Set
- **Benefício**: Proteção adicional contra vulnerabilidades web
- **Como**: Toggle ON

---

### 5. DDoS Protection (Automático)

**Caminho**: `Security` > `DDoS`

✅ **Já Ativo**: Cloudflare protege automaticamente contra DDoS

**Verificar**:
- HTTP DDoS Attack Protection: ON
- Network-layer DDoS Attack Protection: ON

**Nada a fazer**: Já está ativo por padrão com proxy Cloudflare

---

### 6. Security Headers Adicionais (Servidor)

**Caminho**: Configurar no Nginx (servidor)

Adicione estes headers no Nginx para proteção extra:

```nginx
# Content Security Policy
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https://*; connect-src 'self' https://*.supabase.co https://*.stripe.com https://api.mercadopago.com; frame-src 'self' https://*.stripe.com;" always;

# Permissions Policy
add_header Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(self)" always;

# Referrer Policy
add_header Referrer-Policy "strict-origin-when-cross-origin" always;

# X-Frame-Options
add_header X-Frame-Options "SAMEORIGIN" always;

# X-Content-Type-Options
add_header X-Content-Type-Options "nosniff" always;

# X-XSS-Protection
add_header X-XSS-Protection "1; mode=block" always;
```

---

### 7. Monitoramento e Alertas

**Caminho**: `Analytics` > `Security`

#### Configurar Notificações
1. Vá em: `Notifications`
2. Ative alertas para:
   - DDoS attacks
   - Firewall events
   - SSL/TLS certificate expiration
   - High error rates

#### Revisar Logs Regularmente
- `Security` > `Events` - Ver eventos de segurança
- `Analytics` > `Traffic` - Monitorar tráfego anormal
- `Analytics` > `Security` - Ver ameaças bloqueadas

---

### 8. Backup e Disaster Recovery

#### Cloudflare
- Exporte configurações regularmente
- Documente todas as regras criadas
- Mantenha backup dos DNS records

#### Servidor
```bash
# Backup do Nginx
sudo tar -czf backup-nginx-$(date +%Y%m%d).tar.gz /etc/nginx/

# Backup do SSL
sudo tar -czf backup-ssl-$(date +%Y%m%d).tar.gz /etc/letsencrypt/

# Backup do código
tar -czf backup-codigo-$(date +%Y%m%d).tar.gz /var/www/voceagenda.app/
```

---

### 9. Auditoria de Segurança

#### Testes Recomendados

**SSL Labs** (A+ rating):
```
https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app
```

**Security Headers** (A+ rating):
```
https://securityheaders.com/?q=voceagenda.app
```

**Mozilla Observatory**:
```
https://observatory.mozilla.org/analyze/voceagenda.app
```

**OWASP ZAP** (scan de vulnerabilidades):
- Download: https://www.zaproxy.org/
- Scan: voceagenda.app

---

### 10. Boas Práticas Contínuas

#### Diariamente
- [ ] Monitorar Analytics > Security
- [ ] Verificar eventos suspeitos
- [ ] Revisar taxa de erro

#### Semanalmente
- [ ] Revisar Firewall Events
- [ ] Verificar logs do servidor
- [ ] Atualizar dependências (npm audit)

#### Mensalmente
- [ ] Revisar e ajustar Firewall Rules
- [ ] Testar SSL Labs e Security Headers
- [ ] Atualizar certificados se necessário
- [ ] Revisar acessos e permissões

#### Trimestralmente
- [ ] Auditoria completa de segurança
- [ ] Penetration testing (se possível)
- [ ] Revisar e atualizar políticas de segurança
- [ ] Treinar equipe sobre segurança

---

## 📊 Checklist de Implementação

### Prioridade ALTA (Fazer AGORA)
- [ ] Always Use HTTPS
- [ ] TLS 1.3
- [ ] Automatic HTTPS Rewrites
- [ ] Minimum TLS Version: 1.2
- [ ] Bot Fight Mode
- [ ] Browser Integrity Check

### Prioridade MÉDIA (Fazer HOJE)
- [ ] Security Level: Medium
- [ ] Challenge Passage: 30 minutes
- [ ] Opportunistic Encryption
- [ ] Privacy Pass Support
- [ ] Configurar notificações

### Prioridade BAIXA (Fazer ESTA SEMANA)
- [ ] Firewall Rules (Rate Limiting)
- [ ] Security Headers no Nginx
- [ ] Testes de segurança (SSL Labs, Security Headers)
- [ ] Documentar configurações

---

## 🎯 Score de Segurança Esperado

Após implementar todas as medidas:

| Teste | Score Esperado |
|-------|----------------|
| SSL Labs | A+ |
| Security Headers | A+ |
| Mozilla Observatory | A+ |
| Cloudflare Security | Excelente |

---

## ⚠️ Avisos Importantes

### HSTS (HTTP Strict Transport Security)
- ⚠️ **NÃO ATIVE** até ter certeza absoluta que tudo funciona com HTTPS
- Uma vez ativado, não pode ser desativado por 6 meses
- Teste TUDO antes: login, agendamentos, pagamentos, WhatsApp
- Só ative como ÚLTIMO passo

### Firewall Rules
- Teste em ambiente de staging primeiro
- Pode bloquear usuários legítimos se mal configurado
- Monitore eventos após ativar
- Tenha plano de rollback

### Geo-Blocking
- Pode bloquear usuários legítimos viajando
- Considere usar Challenge em vez de Block
- Monitore feedback de usuários

---

## 📚 Recursos Adicionais

### Documentação
- **Cloudflare Security**: https://developers.cloudflare.com/security/
- **OWASP Top 10**: https://owasp.org/www-project-top-ten/
- **SSL Best Practices**: https://github.com/ssllabs/research/wiki/SSL-and-TLS-Deployment-Best-Practices

### Ferramentas
- **SSL Labs**: https://www.ssllabs.com/ssltest/
- **Security Headers**: https://securityheaders.com
- **Mozilla Observatory**: https://observatory.mozilla.org
- **OWASP ZAP**: https://www.zaproxy.org/

### Comunidade
- **Cloudflare Community**: https://community.cloudflare.com/
- **r/cloudflare**: https://reddit.com/r/cloudflare
- **Stack Overflow**: https://stackoverflow.com/questions/tagged/cloudflare

---

## 🎉 Resumo

**Medidas Essenciais** (30 minutos):
1. SSL/TLS configurações adicionais
2. Security Settings básicos
3. Monitoramento ativo

**Medidas Avançadas** (1-2 horas):
1. Firewall Rules
2. Security Headers no Nginx
3. Testes de segurança
4. Documentação

**Manutenção Contínua**:
1. Monitoramento diário
2. Revisão semanal
3. Auditoria mensal
4. Testes trimestrais

---

**Criado em**: 22/02/2026
**Status**: 📋 Pronto para implementação
**Tempo estimado**: 30 minutos (essencial) a 2 horas (completo)
