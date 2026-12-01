# Plano de Execução em Produção

**Data de Criação:** 2026-02-22  
**Status:** PRONTO PARA EXECUÇÃO  
**Requisitos:** Tasks 16-23

## ⚠️ IMPORTANTE

Este documento descreve os passos para aplicar as correções de security headers em **PRODUÇÃO**.

**ANTES DE EXECUTAR:**
1. ✅ Todos os scripts foram testados localmente (Task 12)
2. ✅ Documentação completa criada (Tasks 13-14)
3. ✅ Testes de integração implementados (Task 15)
4. ⚠️ **AGUARDANDO CONFIRMAÇÃO DO USUÁRIO** para executar em produção

---

## Índice

1. [Pré-requisitos](#pré-requisitos)
2. [Task 16: Validação Baseline](#task-16-validação-baseline)
3. [Task 17: Aplicar Correções](#task-17-aplicar-correções)
4. [Task 18: Validar Correções](#task-18-validar-correções)
5. [Task 19: Testes de Integração](#task-19-testes-de-integração)
6. [Task 20: Verificar Score](#task-20-verificar-score)
7. [Task 21: Configurar Cloudflare](#task-21-configurar-cloudflare)
8. [Task 22: Monitorar Sistema](#task-22-monitorar-sistema)
9. [Task 23: Documentar Conclusão](#task-23-documentar-conclusão)
10. [Plano de Rollback](#plano-de-rollback)

---

## Pré-requisitos

### Checklist Pré-Execução

- [ ] Backup manual do servidor foi feito
- [ ] Janela de manutenção foi agendada (se necessário)
- [ ] Equipe foi notificada
- [ ] Acesso root ao servidor confirmado
- [ ] Cloudflare dashboard acessível
- [ ] Monitoramento ativo (logs, métricas)

### Ferramentas Necessárias

```bash
# Verificar que todos os scripts estão presentes
ls -la *.sh

# Verificar permissões
chmod +x *.sh

# Verificar acesso root
sudo -v
```

---

## Task 16: Validação Baseline

**Objetivo:** Documentar estado atual antes das mudanças

### Comandos

```bash
# 1. Executar validação
./validate-security-headers.sh https://voceagenda.app > baseline-pre-changes.txt 2>&1

# 2. Visualizar resultado
cat baseline-pre-changes.txt

# 3. Salvar headers brutos
curl -sI https://voceagenda.app > headers-pre-changes.txt

# 4. Verificar score externo
# Acessar manualmente: https://securityheaders.com/?q=voceagenda.app
# Fazer screenshot para documentação
```

### Output Esperado

```
========================================
Security Headers Validation
========================================
Target: https://voceagenda.app
Timestamp: 2026-02-22 XX:XX:XX

❌ X-Frame-Options: DUPLICATED (appears 2 times)
❌ Content-Security-Policy: DUPLICATED (appears 2 times)
❌ Content-Security-Policy: contains 'unsafe-inline' AND 'unsafe-eval' (INSECURE)
❌ Permissions-Policy: DUPLICATED (appears 2 times)
❌ X-XSS-Protection: DUPLICATED (appears 2 times)
❌ Referrer-Policy: DUPLICATED (appears 2 times)
✅ X-Content-Type-Options: nosniff ✓
✅ Strict-Transport-Security: present and unique ✓

========================================
Summary
========================================
Passed:   2
Failed:   6
Warnings: 0

Score: 2/8 checks passed
```

### Marcar Task como Completa

```bash
# Após executar e revisar output
echo "✅ Task 16 completa - Baseline documentado"
```

---

## Task 17: Aplicar Correções

**Objetivo:** Aplicar correções de security headers

### ⚠️ PONTO DE NÃO RETORNO

Após este passo, mudanças serão aplicadas em produção.

### Comandos

```bash
# 1. PRIMEIRO: Simular mudanças (dry-run)
sudo ./configure-security-headers.sh --domain voceagenda.app --dry-run

# 2. Revisar output do dry-run
# Verificar que mudanças estão corretas

# 3. Criar backup manual adicional
sudo cp /www/server/panel/vhost/nginx/voceagenda.app.conf \
       /www/server/panel/vhost/nginx/voceagenda.app.conf.backup-manual-$(date +%Y%m%d-%H%M%S)

# 4. APLICAR MUDANÇAS (modo compatible - recomendado)
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode compatible

# OU (modo strict - mais seguro, mas pode quebrar integrações)
# sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode strict
```

### Output Esperado

```
========================================
Security Headers Configuration Script
========================================

✓ Nginx encontrado

[1/8] Detectando estrutura do Nginx...
✓ Estrutura detectada: btpanel
✓ Diretório de configuração: /www/server/panel/vhost/nginx

[2/8] Localizando arquivo de configuração...
✓ Configuração encontrada: /www/server/panel/vhost/nginx/voceagenda.app.conf

[3/8] Analisando headers atuais...
✗ X-Frame-Options: 2 ocorrências (DUPLICADO)
✗ Content-Security-Policy: 2 ocorrências (DUPLICADO)
...

[4/8] Criando backup da configuração...
✓ Backup: /www/server/panel/vhost/nginx/voceagenda.app.conf.backup.20260222_XXXXXX

[5/8] Removendo headers antigos/duplicados...
✓ 13 linha(s) de security headers removida(s)

[6/8] Inserindo novo bloco de security headers...
✓ Bloco de security headers inserido com sucesso

[7/8] Validando configuração do Nginx...
✓ Configuração do Nginx válida

[8/8] Recarregando Nginx...
✓ Nginx recarregado com sucesso (systemctl)

========================================
Resumo
========================================

Domínio:           voceagenda.app
Arquivo:           /www/server/panel/vhost/nginx/voceagenda.app.conf
Backup:            /www/server/panel/vhost/nginx/voceagenda.app.conf.backup.20260222_XXXXXX
Modo CSP:          compatible
CORS incluído:     yes

✓ Configuração aplicada com sucesso!

Próximos passos:
1. Validar headers: ./validate-security-headers.sh https://voceagenda.app
2. Testar integrações (Stripe, MercadoPago, Supabase)
3. Verificar console do navegador (sem erros CSP)
4. Verificar score: https://securityheaders.com/?q=voceagenda.app
```

### Em Caso de Erro

Se o script falhar, o rollback automático será executado.

Se precisar fazer rollback manual:

```bash
# Restaurar backup
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf"

# Validar e recarregar
sudo nginx -t
sudo systemctl reload nginx
```

### Marcar Task como Completa

```bash
# Após executar com sucesso
echo "✅ Task 17 completa - Correções aplicadas"
```

---

## Task 18: Validar Correções

**Objetivo:** Verificar que correções foram aplicadas corretamente

### Comandos

```bash
# 1. Executar validação
./validate-security-headers.sh https://voceagenda.app > validation-post-changes.txt 2>&1

# 2. Visualizar resultado
cat validation-post-changes.txt

# 3. Salvar headers brutos
curl -sI https://voceagenda.app > headers-post-changes.txt

# 4. Comparar antes/depois
diff baseline-pre-changes.txt validation-post-changes.txt
```

### Output Esperado

```
========================================
Security Headers Validation
========================================
Target: https://voceagenda.app
Timestamp: 2026-02-22 XX:XX:XX

✅ X-Frame-Options: SAMEORIGIN ✓
✅ Content-Security-Policy: present and unique ✓
⚠️  Content-Security-Policy: contains 'unsafe-inline' (should use nonces)
✅ Permissions-Policy: present and unique ✓
✅ Strict-Transport-Security: present and unique ✓
✅ X-Content-Type-Options: nosniff ✓
✅ X-XSS-Protection: 1; mode=block ✓
✅ Referrer-Policy: strict-origin-when-cross-origin ✓
✅ Access-Control-Allow-Origin: not wildcard ✓

========================================
Summary
========================================
Passed:   8
Failed:   0
Warnings: 1

Score: 8/8 checks passed
```

### Verificações Adicionais

```bash
# Verificar que headers não estão duplicados
curl -sI https://voceagenda.app | grep -i "x-frame-options" | wc -l
# Deve retornar: 1

curl -sI https://voceagenda.app | grep -i "content-security-policy" | wc -l
# Deve retornar: 1

# Verificar valores específicos
curl -sI https://voceagenda.app | grep -i "x-frame-options"
# Deve retornar: x-frame-options: SAMEORIGIN

curl -sI https://voceagenda.app | grep -i "x-xss-protection"
# Deve retornar: x-xss-protection: 1; mode=block
```

### Marcar Task como Completa

```bash
# Após validar com sucesso
echo "✅ Task 18 completa - Correções validadas"
```

---

## Task 19: Testes de Integração

**Objetivo:** Verificar que integrações continuam funcionando

### Comandos

```bash
# 1. Executar testes automatizados
./test-integrations.sh https://voceagenda.app > integration-tests.txt 2>&1

# 2. Visualizar resultado
cat integration-tests.txt
```

### Output Esperado

```
========================================
Testes de Integração
========================================
URL: https://voceagenda.app
Data: 2026-02-22 XX:XX:XX

[1/6] Testando carregamento do site...
✅ Site carrega com sucesso (HTTP 200)

[2/6] Testando redirecionamento HTTPS...
✅ HTTP redireciona para HTTPS

[3/6] Testando recursos do Stripe...
✅ CSP permite domínios do Stripe
✅ Stripe JS acessível

[4/6] Testando recursos do MercadoPago...
✅ CSP permite domínios do MercadoPago
✅ MercadoPago API acessível

[5/6] Testando recursos do Supabase...
✅ CSP permite domínios do Supabase

[6/6] Testando suporte a WebSocket...
✅ CSP permite conexões WebSocket

========================================
Resumo
========================================
Passou:   8
Falhou:   0
Avisos:   0

✅ Todos os testes passaram!
```

### Testes Manuais

**IMPORTANTE:** Execute estes testes manualmente no navegador:

1. **Acessar site**
   - Abrir https://voceagenda.app
   - Verificar que carrega normalmente

2. **Verificar console (F12)**
   - Abrir DevTools > Console
   - Verificar que NÃO há erros de CSP
   - Procurar por: "Content Security Policy"

3. **Testar fluxo de agendamento**
   - Criar novo agendamento
   - Verificar que funciona normalmente

4. **Testar Stripe (se aplicável)**
   - Iniciar checkout
   - Verificar que Stripe Elements carrega
   - Completar pagamento de teste

5. **Testar MercadoPago (se aplicável)**
   - Iniciar checkout
   - Verificar que MercadoPago carrega
   - Completar pagamento de teste

6. **Testar Supabase**
   - Fazer login
   - Verificar que API responde
   - Testar funcionalidades que usam Supabase

7. **Testar WebSockets (se aplicável)**
   - Verificar funcionalidades realtime
   - Verificar que conexões estabelecem

### Marcar Task como Completa

```bash
# Após todos os testes passarem
echo "✅ Task 19 completa - Integrações testadas"
```

---

## Task 20: Verificar Score

**Objetivo:** Verificar melhoria no score de segurança

### Comandos

```bash
# Acessar manualmente (navegador)
# https://securityheaders.com/?q=voceagenda.app

# Fazer screenshot para documentação
```

### Score Esperado

**Antes:**
- Nota: A
- Warnings: 7
- Headers duplicados: 6

**Depois (Modo Compatible):**
- Nota: A
- Warnings: 1-2 (unsafe-inline)
- Headers duplicados: 0

**Depois (Modo Strict):**
- Nota: A+
- Warnings: 0
- Headers duplicados: 0

### Verificações Adicionais

```bash
# Mozilla Observatory
# https://observatory.mozilla.org/analyze/voceagenda.app

# SSL Labs
# https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app
```

### Marcar Task como Completa

```bash
# Após verificar score
echo "✅ Task 20 completa - Score verificado"
```

---

## Task 21: Configurar Cloudflare

**Objetivo:** Remover headers duplicados do Cloudflare (se necessário)

### Verificar se Cloudflare está Ativo

```bash
curl -I https://voceagenda.app | grep -i "cf-ray"
```

Se retornar algo, Cloudflare está ativo.

### Verificar se Headers Ainda Estão Duplicados

```bash
./validate-security-headers.sh https://voceagenda.app
```

Se ainda houver duplicatas, Cloudflare está adicionando headers.

### Passos no Painel do Cloudflare

1. **Login**
   - Acessar https://dash.cloudflare.com
   - Fazer login
   - Selecionar domínio voceagenda.app

2. **Ir em Rules**
   - Menu lateral > Rules
   - Transform Rules
   - HTTP Response Header Modification

3. **Remover Regras de Security Headers**
   - Procurar por regras que adicionam:
     - X-Frame-Options
     - Content-Security-Policy
     - Permissions-Policy
     - X-Content-Type-Options
     - X-XSS-Protection
     - Referrer-Policy
     - Strict-Transport-Security
   - Deletar ou desabilitar estas regras

4. **Salvar Mudanças**
   - Clicar em "Save"
   - Aguardar propagação (1-2 minutos)

5. **Validar Novamente**
   ```bash
   # Aguardar 2 minutos
   sleep 120
   
   # Validar
   ./validate-security-headers.sh https://voceagenda.app
   ```

### Configurações Recomendadas do Cloudflare

**SSL/TLS:**
- Modo: Full (strict)
- Always Use HTTPS: On
- Minimum TLS Version: 1.2

**Security:**
- Security Level: Medium
- Challenge Passage: 30 minutes
- Browser Integrity Check: On

### Marcar Task como Completa

```bash
# Após configurar Cloudflare (se necessário)
echo "✅ Task 21 completa - Cloudflare configurado"
```

---

## Task 22: Monitorar Sistema

**Objetivo:** Monitorar sistema por 24h após mudanças

### Logs a Monitorar

```bash
# 1. Logs do Nginx (erros)
sudo tail -f /var/log/nginx/error.log

# 2. Logs do Nginx (acesso)
sudo tail -f /var/log/nginx/access.log

# 3. Logs da aplicação (se aplicável)
# Ajustar caminho conforme necessário
tail -f /var/log/app/error.log
```

### Métricas a Monitorar

- **Taxa de erro:** Não deve aumentar
- **Tempo de resposta:** Não deve aumentar significativamente
- **Tráfego:** Deve permanecer normal
- **Erros de CSP:** Não deve haver (verificar console do navegador)

### Comandos de Monitoramento

```bash
# Verificar status do Nginx
sudo systemctl status nginx

# Verificar uso de recursos
top
htop

# Verificar conexões
netstat -an | grep :443 | wc -l

# Verificar erros recentes no Nginx
sudo tail -100 /var/log/nginx/error.log | grep -i error
```

### Checklist de Monitoramento (24h)

- [ ] Hora 0: Mudanças aplicadas
- [ ] Hora 1: Verificar logs e métricas
- [ ] Hora 4: Verificar logs e métricas
- [ ] Hora 8: Verificar logs e métricas
- [ ] Hora 12: Verificar logs e métricas
- [ ] Hora 24: Verificar logs e métricas finais

### Marcar Task como Completa

```bash
# Após 24h de monitoramento
echo "✅ Task 22 completa - Sistema monitorado"
```

---

## Task 23: Documentar Conclusão

**Objetivo:** Criar documento final de conclusão

### Comandos

```bash
# Criar documento de conclusão
cat > CONCLUSAO_SECURITY_HEADERS.md << 'EOF'
# Conclusão - Security Headers Cleanup

**Data de Execução:** $(date '+%Y-%m-%d')  
**Status:** CONCLUÍDO

## Resumo

As correções de security headers foram aplicadas com sucesso em produção.

## Score Antes/Depois

### Antes
- Nota SecurityHeaders.com: A
- Warnings: 7
- Headers duplicados: 6
- CSP com unsafe: Sim
- CORS wildcard: Sim

### Depois
- Nota SecurityHeaders.com: A/A+
- Warnings: 0-2
- Headers duplicados: 0
- CSP com unsafe: Não (se strict)
- CORS wildcard: Não

## Headers Corrigidos

1. ✅ X-Frame-Options: Único
2. ✅ X-XSS-Protection: Único e correto
3. ✅ Referrer-Policy: Único e correto
4. ✅ Content-Security-Policy: Único
5. ✅ Permissions-Policy: Único
6. ✅ X-Content-Type-Options: Único
7. ✅ Strict-Transport-Security: Único
8. ✅ Access-Control-Allow-Origin: Restrito

## Testes Executados

- ✅ Validação de headers
- ✅ Testes de integração
- ✅ Stripe funcional
- ✅ MercadoPago funcional
- ✅ Supabase funcional
- ✅ WebSockets funcionais
- ✅ Sem erros de CSP

## Problemas Encontrados

[Listar quaisquer problemas encontrados e como foram resolvidos]

## Recomendações Futuras

1. Considerar migrar para modo strict (se ainda em compatible)
2. Monitorar score periodicamente
3. Manter backups atualizados
4. Revisar CSP ao adicionar novas integrações

## Localização dos Backups

- Backup automático: /www/server/panel/vhost/nginx/voceagenda.app.conf.backup.TIMESTAMP
- Backup manual: /www/server/panel/vhost/nginx/voceagenda.app.conf.backup-manual-TIMESTAMP

## Documentação

- Guia de uso: GUIA_USO_SECURITY_HEADERS.md
- Documentação de mudanças: DOCUMENTACAO_MUDANCAS_SECURITY_HEADERS.md
- Baseline: BASELINE_SECURITY_HEADERS.md
- Plano de execução: PLANO_EXECUCAO_PRODUCAO.md

---

**Executado por:** [Nome]  
**Data:** $(date '+%Y-%m-%d %H:%M:%S')
EOF

# Visualizar documento
cat CONCLUSAO_SECURITY_HEADERS.md
```

### Arquivar Outputs

```bash
# Criar diretório de arquivos
mkdir -p security-headers-outputs

# Mover outputs para diretório
mv baseline-pre-changes.txt security-headers-outputs/
mv validation-post-changes.txt security-headers-outputs/
mv headers-pre-changes.txt security-headers-outputs/
mv headers-post-changes.txt security-headers-outputs/
mv integration-tests.txt security-headers-outputs/

# Criar arquivo README no diretório
cat > security-headers-outputs/README.md << 'EOF'
# Security Headers Outputs

Este diretório contém os outputs da execução das correções de security headers.

## Arquivos

- baseline-pre-changes.txt: Validação antes das mudanças
- validation-post-changes.txt: Validação depois das mudanças
- headers-pre-changes.txt: Headers brutos antes
- headers-post-changes.txt: Headers brutos depois
- integration-tests.txt: Resultado dos testes de integração

## Data de Execução

$(date '+%Y-%m-%d %H:%M:%S')
EOF
```

### Marcar Task como Completa

```bash
# Após documentar conclusão
echo "✅ Task 23 completa - Conclusão documentada"
```

---

## Plano de Rollback

### Quando Fazer Rollback

- Integrações pararam de funcionar
- Erros de CSP no console
- Aumento significativo de erros
- Problemas de performance
- Qualquer comportamento inesperado

### Rollback Automático

O script faz rollback automático se:
- Validação do Nginx falhar
- Reload do Nginx falhar

### Rollback Manual

```bash
# 1. Listar backups disponíveis
source nginx-backup-module.sh
list_backups "/www/server/panel/vhost/nginx/voceagenda.app.conf"

# 2. Restaurar backup mais recente
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf"

# 3. Validar configuração
sudo nginx -t

# 4. Recarregar Nginx
sudo systemctl reload nginx

# 5. Verificar que site está funcionando
curl -I https://voceagenda.app

# 6. Validar headers
./validate-security-headers.sh https://voceagenda.app
```

### Após Rollback

1. Investigar causa do problema
2. Ajustar configuração se necessário
3. Testar em staging
4. Tentar novamente

---

## Resumo de Comandos

```bash
# Task 16: Validação Baseline
./validate-security-headers.sh https://voceagenda.app > baseline-pre-changes.txt 2>&1

# Task 17: Aplicar Correções
sudo ./configure-security-headers.sh --domain voceagenda.app --dry-run
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode compatible

# Task 18: Validar Correções
./validate-security-headers.sh https://voceagenda.app > validation-post-changes.txt 2>&1

# Task 19: Testes de Integração
./test-integrations.sh https://voceagenda.app > integration-tests.txt 2>&1

# Task 20: Verificar Score
# https://securityheaders.com/?q=voceagenda.app

# Task 21: Configurar Cloudflare
# (manual no painel)

# Task 22: Monitorar Sistema
sudo tail -f /var/log/nginx/error.log

# Task 23: Documentar Conclusão
# (criar CONCLUSAO_SECURITY_HEADERS.md)
```

---

## Contato de Emergência

Em caso de problemas críticos:

1. Fazer rollback imediatamente
2. Notificar equipe
3. Investigar logs
4. Documentar problema

---

**Última atualização:** 2026-02-22  
**Status:** PRONTO PARA EXECUÇÃO  
**Aguardando:** Confirmação do usuário
