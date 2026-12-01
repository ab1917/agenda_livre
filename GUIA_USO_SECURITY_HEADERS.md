# Guia de Uso - Security Headers Cleanup

**Data:** 2026-02-22  
**Versão:** 1.0  
**Requisitos:** 12.1, 12.2, 12.3, 12.4, 12.5

## Índice

1. [Pré-requisitos](#pré-requisitos)
2. [Scripts Disponíveis](#scripts-disponíveis)
3. [Uso Básico](#uso-básico)
4. [Opções Avançadas](#opções-avançadas)
5. [Processo de Rollback](#processo-de-rollback)
6. [Troubleshooting](#troubleshooting)
7. [Validação](#validação)

---

## Pré-requisitos

### Sistema

- **Sistema Operacional:** Linux (Debian/Ubuntu/CentOS/RHEL ou BT-Panel/aaPanel)
- **Nginx:** Instalado e rodando
- **Permissões:** Acesso root (sudo)
- **Ferramentas:** bash, curl, grep, sed, awk

### Verificação

```bash
# Verificar se Nginx está instalado
nginx -v

# Verificar se está rodando
systemctl status nginx
# ou
service nginx status

# Verificar permissões
sudo -v
```

---

## Scripts Disponíveis

### 1. `validate-security-headers.sh`

**Função:** Valida security headers de um site

**Uso:**
```bash
./validate-security-headers.sh [URL]
```

**Exemplo:**
```bash
./validate-security-headers.sh https://voceagenda.app
```

**Output:**
- ✅ Headers corretos (únicos, valores esperados)
- ❌ Headers com problemas (duplicados, valores incorretos)
- ⚠️ Warnings (headers que podem ser melhorados)
- Score final (X/Y checks passed)

---

### 2. `configure-security-headers.sh`

**Função:** Aplica correções de security headers no Nginx

**Uso:**
```bash
sudo ./configure-security-headers.sh [OPTIONS]
```

**Opções:**

| Opção | Descrição | Padrão |
|-------|-----------|--------|
| `--domain DOMAIN` | Domínio a configurar | voceagenda.app |
| `--dry-run` | Simular sem aplicar mudanças | (não) |
| `--csp-mode MODE` | Modo CSP: `strict` ou `compatible` | compatible |
| `--no-cors` | Não incluir headers CORS | (incluir) |
| `--help` | Mostrar ajuda | - |

**Exemplos:**

```bash
# Simular mudanças (recomendado primeiro)
sudo ./configure-security-headers.sh --domain voceagenda.app --dry-run

# Aplicar mudanças com CSP compatível (recomendado)
sudo ./configure-security-headers.sh --domain voceagenda.app

# Aplicar com CSP strict (mais seguro, pode quebrar integrações)
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode strict

# Aplicar sem CORS
sudo ./configure-security-headers.sh --domain voceagenda.app --no-cors
```

---

### 3. Módulos (para uso avançado)

Estes são módulos que podem ser importados em scripts customizados:

- `nginx-backup-module.sh` - Funções de backup e restore
- `nginx-structure-detection.sh` - Detecção de estrutura Nginx
- `nginx-header-cleanup.sh` - Remoção de headers duplicados
- `nginx-security-headers-template.sh` - Templates de headers

**Uso:**
```bash
source nginx-backup-module.sh
create_backup "/etc/nginx/sites-available/mysite.conf"
```

---

## Uso Básico

### Fluxo Recomendado

#### 1. Validar Estado Atual

```bash
./validate-security-headers.sh https://voceagenda.app
```

Anote os problemas encontrados.

#### 2. Simular Correções

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --dry-run
```

Revise o output para entender o que será feito:
- Quais headers serão removidos
- Qual bloco será inserido
- Onde será inserido

#### 3. Aplicar Correções

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app
```

O script irá:
1. Detectar estrutura do Nginx
2. Localizar arquivo de configuração
3. Analisar headers atuais
4. Criar backup automático
5. Remover headers antigos/duplicados
6. Inserir novo bloco consolidado
7. Validar configuração (nginx -t)
8. Recarregar Nginx

Se qualquer etapa falhar, o backup será restaurado automaticamente.

#### 4. Validar Correções

```bash
./validate-security-headers.sh https://voceagenda.app
```

Verifique que todos os checks passam.

#### 5. Testar Integrações

- Acessar o site e verificar que carrega normalmente
- Testar checkout Stripe
- Testar checkout MercadoPago
- Verificar console do navegador (F12) - não deve haver erros de CSP
- Testar funcionalidades críticas

---

## Opções Avançadas

### Modo CSP

#### Compatible (Padrão)

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode compatible
```

**Características:**
- Inclui `'unsafe-inline'` e `'unsafe-eval'` no CSP
- Mais compatível com integrações de terceiros
- Menos seguro contra XSS
- **Recomendado para produção** se houver problemas com modo strict

#### Strict

```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode strict
```

**Características:**
- Remove `'unsafe-inline'` e `'unsafe-eval'` do CSP
- Mais seguro contra XSS
- Pode quebrar integrações que dependem de scripts inline
- **Recomendado** se as integrações funcionarem sem unsafe

**Como testar:**
1. Aplicar em staging primeiro
2. Testar todas as integrações
3. Verificar console do navegador
4. Se tudo funcionar, aplicar em produção

### CORS

Por padrão, o script inclui headers CORS com lista restritiva de origens.

**Para desabilitar CORS:**
```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --no-cors
```

**Origens permitidas por padrão:**
- https://voceagenda.app
- https://www.voceagenda.app
- https://checkout.stripe.com
- https://js.stripe.com
- https://api.mercadopago.com

**Para adicionar mais origens:**
Edite o arquivo de configuração manualmente após aplicar o script, ou modifique o template em `nginx-security-headers-template.sh`.

---

## Processo de Rollback

### Rollback Automático

O script faz rollback automático se:
- Validação do Nginx falhar (nginx -t)
- Reload do Nginx falhar

Nestes casos, o backup é restaurado e o Nginx é recarregado com a configuração anterior.

### Rollback Manual

Se precisar reverter manualmente:

#### 1. Listar Backups Disponíveis

```bash
source nginx-backup-module.sh
list_backups "/www/server/panel/vhost/nginx/voceagenda.app.conf"
```

#### 2. Restaurar Backup Específico

```bash
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf" "20260222_181705"
```

Ou restaurar o mais recente:

```bash
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf"
```

#### 3. Validar e Recarregar

```bash
sudo nginx -t
sudo systemctl reload nginx
```

#### 4. Verificar

```bash
./validate-security-headers.sh https://voceagenda.app
```

---

## Troubleshooting

### Problema: "Nginx não está instalado"

**Solução:**
```bash
# Verificar se Nginx está no PATH
which nginx

# Se não estiver, instalar
sudo apt-get install nginx  # Debian/Ubuntu
sudo yum install nginx      # CentOS/RHEL
```

### Problema: "Configuração não encontrada para domínio"

**Causas possíveis:**
1. Domínio incorreto
2. Arquivo de configuração em local não padrão

**Solução:**
```bash
# Procurar manualmente
sudo find /etc/nginx -name "*.conf" -exec grep -l "voceagenda.app" {} \;
sudo find /www/server -name "*.conf" -exec grep -l "voceagenda.app" {} \;

# Usar o domínio correto
sudo ./configure-security-headers.sh --domain SEU_DOMINIO.com
```

### Problema: "Configuração inválida" após aplicar

**Sintomas:**
- nginx -t falha
- Backup é restaurado automaticamente

**Solução:**
1. Verificar logs de erro:
```bash
sudo nginx -t
```

2. Se o problema persistir, reportar o erro com:
   - Output do nginx -t
   - Conteúdo do arquivo de configuração
   - Estrutura do Nginx (Debian/CentOS/BT-Panel)

### Problema: "Integrações pararam de funcionar"

**Sintomas:**
- Stripe/MercadoPago não carregam
- Erros de CSP no console do navegador

**Solução:**

1. **Verificar console do navegador (F12):**
   - Procurar por erros de CSP
   - Identificar quais domínios estão sendo bloqueados

2. **Usar modo compatible:**
```bash
sudo ./configure-security-headers.sh --domain voceagenda.app --csp-mode compatible
```

3. **Ou fazer rollback:**
```bash
source nginx-backup-module.sh
restore_backup "/www/server/panel/vhost/nginx/voceagenda.app.conf"
sudo nginx -t
sudo systemctl reload nginx
```

### Problema: "Headers ainda duplicados após aplicar"

**Causa:** Cloudflare também está adicionando headers

**Solução:**

1. Verificar se Cloudflare está ativo:
```bash
curl -I https://voceagenda.app | grep -i "cf-ray"
```

2. Se sim, acessar painel do Cloudflare:
   - Rules > Transform Rules > HTTP Response Header Modification
   - Remover regras que adicionam security headers
   - Deixar Nginx gerenciar todos os headers

3. Validar novamente:
```bash
./validate-security-headers.sh https://voceagenda.app
```

### Problema: "Permissão negada"

**Solução:**
```bash
# Executar com sudo
sudo ./configure-security-headers.sh --domain voceagenda.app

# Ou usar dry-run sem sudo (apenas para simular)
./configure-security-headers.sh --domain voceagenda.app --dry-run
```

---

## Validação

### Validação Local

```bash
./validate-security-headers.sh https://voceagenda.app
```

**Checks realizados:**
- ✅ X-Frame-Options único e correto
- ✅ Content-Security-Policy único e sem unsafe (se strict)
- ✅ Permissions-Policy único
- ✅ Strict-Transport-Security único
- ✅ X-Content-Type-Options único e correto
- ✅ X-XSS-Protection único e correto
- ✅ Referrer-Policy único e correto
- ✅ CORS não-wildcard (se configurado)

### Validação Externa

#### SecurityHeaders.com

```
https://securityheaders.com/?q=voceagenda.app
```

**Objetivo:** Nota A ou A+

#### Mozilla Observatory

```
https://observatory.mozilla.org/analyze/voceagenda.app
```

**Objetivo:** Score 80+

### Validação de Integrações

**Checklist:**

- [ ] Site carrega normalmente
- [ ] Sem erros no console do navegador (F12)
- [ ] Stripe Checkout funciona
- [ ] MercadoPago funciona
- [ ] Supabase conecta
- [ ] WebSockets funcionam
- [ ] Todas as funcionalidades críticas testadas

---

## Localização dos Arquivos

### Scripts

```
/www/wwwroot/agenda_livre/
├── validate-security-headers.sh
├── configure-security-headers.sh
├── nginx-backup-module.sh
├── nginx-structure-detection.sh
├── nginx-header-cleanup.sh
└── nginx-security-headers-template.sh
```

### Backups

```
/etc/nginx/backups/
└── voceagenda.app.conf.backup.TIMESTAMP
```

Ou (BT-Panel):

```
/www/server/panel/vhost/nginx/
└── voceagenda.app.conf.backup.TIMESTAMP
```

### Configuração

```
/www/server/panel/vhost/nginx/voceagenda.app.conf
```

---

## Suporte

Para problemas ou dúvidas:

1. Verificar este guia primeiro
2. Verificar logs do Nginx: `/var/log/nginx/error.log`
3. Executar em modo dry-run para diagnosticar
4. Consultar documentação da spec: `/root/.kiro/specs/security-headers-cleanup/`

---

**Última atualização:** 2026-02-22  
**Autor:** Security Headers Cleanup Script  
**Versão:** 1.0
