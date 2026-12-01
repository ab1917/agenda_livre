# Comandos Rápidos - Security Headers

**Referência rápida de comandos mais usados**

---

## 🔍 Validação

### Validar headers do site

```bash
./validate-security-headers.sh https://voceagenda.app
```

### Salvar resultado em arquivo

```bash
./validate-security-headers.sh https://voceagenda.app > resultado.txt 2>&1
```

### Ver headers brutos

```bash
curl -sI https://voceagenda.app
```

### Contar headers duplicados

```bash
curl -sI https://voceagenda.app | grep -i "x-frame-options" | wc -l
```

---

## 🛠️ Configuração

### Simular mudanças (dry-run)

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --dry-run
```

### Aplicar mudanças (modo compatible)

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode compatible
```

### Aplicar mudanças (modo strict)

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode strict
```

### Aplicar sem CORS

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --no-cors
```

---

## 🧪 Testes

### Testar integrações

```bash
./test-integrations.sh https://voceagenda.app
```

### Salvar resultado dos testes

```bash
./test-integrations.sh https://voceagenda.app > testes.txt 2>&1
```

---

## 💾 Backup e Restore

### Listar backups

```bash
source nginx-backup-module.sh
list_backups "/www/server/panel/vhost/nginx/voceagenda.app.conf"
```

### Criar backup manual

```bash
source nginx-backup-module.sh
create_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf"
```

### Restaurar backup mais recente

```bash
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf"
```

### Restaurar backup específico

```bash
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf" "20260222_181705"
```

---

## 🔧 Nginx

### Validar configuração

```bash
sudo nginx -t
```

### Recarregar Nginx

```bash
sudo systemctl reload nginx
```

### Ver status do Nginx

```bash
sudo systemctl status nginx
```

### Ver logs de erro

```bash
sudo tail -f /var/log/nginx/error.log
```

### Ver logs de acesso

```bash
sudo tail -f /var/log/nginx/access.log
```

---

## 📊 Análise

### Analisar headers de um arquivo

```bash
source nginx-header-cleanup.sh
analyze_headers "/www/server/panel/vhost/nginx/voceagenda.app.conf"
```

### Contar ocorrências de um header

```bash
source nginx-header-cleanup.sh
count_header_occurrences "/www/server/panel/vhost/nginx/voceagenda.app.conf" "X-Frame-Options"
```

---

## 🌐 Cloudflare

### Verificar se Cloudflare está ativo

```bash
curl -I https://voceagenda.app | grep -i "cf-ray"
```

### Ver todos os headers do Cloudflare

```bash
curl -I https://voceagenda.app | grep -i "^cf-"
```

---

## 📁 Arquivos

### Localizar arquivo de configuração

```bash
source nginx-structure-detection.sh
find_domain_config "voceagenda.app"
```

### Ver estrutura do Nginx

```bash
source nginx-structure-detection.sh
detect_nginx_structure
```

### Listar todos os domínios

```bash
source nginx-structure-detection.sh
list_all_domains
```

---

## 🔄 Rollback Rápido

### Rollback completo (uma linha)

```bash
source nginx-backup-module.sh && restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf" && sudo nginx -t && sudo systemctl reload nginx
```

---

## 📋 Produção

### Executar todas as tasks de produção

```bash
# Task 16: Validação baseline
./validate-security-headers.sh https://voceagenda.app > baseline-pre-changes.txt 2>&1

# Task 17: Aplicar correções
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode compatible

# Task 18: Validar correções
./validate-security-headers.sh https://voceagenda.app > validation-post-changes.txt 2>&1

# Task 19: Testes de integração
./test-integrations.sh https://voceagenda.app > integration-tests.txt 2>&1

# Task 20-23: Ver PLANO_EXECUCAO_PRODUCAO.md
```

---

## 🆘 Emergência

### Rollback imediato

```bash
# 1. Restaurar backup
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf"

# 2. Validar
sudo nginx -t

# 3. Recarregar
sudo systemctl reload nginx

# 4. Verificar
curl -I https://voceagenda.app
```

### Ver último erro do Nginx

```bash
sudo tail -20 /var/log/nginx/error.log
```

---

## 📖 Documentação

### Ver guia de uso

```bash
cat GUIA_USO_SECURITY_HEADERS.md
```

### Ver documentação de mudanças

```bash
cat DOCUMENTACAO_MUDANCAS_SECURITY_HEADERS.md
```

### Ver plano de produção

```bash
cat PLANO_EXECUCAO_PRODUCAO.md
```

### Ver baseline

```bash
cat BASELINE_SECURITY_HEADERS.md
```

### Ver índice

```bash
cat INDEX_SECURITY_HEADERS.md
```

---

## 🔗 Links Externos

### Validar no SecurityHeaders.com

```
https://securityheaders.com/?q=voceagenda.app
```

### Validar no Mozilla Observatory

```
https://observatory.mozilla.org/analyze/voceagenda.app
```

### Testar SSL

```
https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app
```

---

## 💡 Dicas

### Sempre testar em dry-run primeiro

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --dry-run
```

### Criar backup manual antes de mudanças importantes

```bash
sudo cp /www/server/panel/vhost/nginx/voceagenda.app.conf \
       /www/server/panel/vhost/nginx/voceagenda.app.conf.backup-manual-$(date +%Y%m%d-%H%M%S)
```

### Verificar permissões dos scripts

```bash
chmod +x *.sh
```

### Ver ajuda de um script

```bash
./configure-security-headers.sh --help
```

---

**Última atualização:** 2026-02-22  
**Referência:** INDEX_SECURITY_HEADERS.md
