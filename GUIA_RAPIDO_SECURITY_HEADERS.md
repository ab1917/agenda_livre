# 🚀 Guia Rápido - Configurar Security Headers

**Objetivo**: Configurar security headers no Nginx para alcançar score A+ no Security Headers

**Tempo estimado**: 10-15 minutos

---

## 📋 Pré-requisitos

- Acesso SSH ao servidor (root ou sudo)
- Nginx instalado
- Certificado SSL configurado
- Domínio: voceagenda.app

---

## 🎯 Opção 1: Script Automatizado (RECOMENDADO)

### Passo 1: Copiar Script para o Servidor

No seu computador local, copie o script para o servidor:

```bash
scp configure-nginx-security.sh root@91.108.124.160:/root/
```

### Passo 2: Conectar ao Servidor

```bash
ssh root@91.108.124.160
```

### Passo 3: Executar Script

```bash
cd /root
chmod +x configure-nginx-security.sh
sudo ./configure-nginx-security.sh
```

O script vai:
- ✅ Criar backup da configuração atual
- ✅ Criar nova configuração com security headers
- ✅ Testar configuração
- ✅ Recarregar Nginx
- ✅ Verificar headers

### Passo 4: Testar

```bash
# Copiar script de teste
scp test-security-headers.sh root@91.108.124.160:/root/

# No servidor
chmod +x test-security-headers.sh
./test-security-headers.sh
```

---

## 🔧 Opção 2: Manual

### Passo 1: Conectar ao Servidor

```bash
ssh root@91.108.124.160
```

### Passo 2: Criar Backup

```bash
sudo mkdir -p /etc/nginx/backups
sudo cp /etc/nginx/sites-available/voceagenda.app /etc/nginx/backups/voceagenda.app.backup.$(date +%Y%m%d_%H%M%S)
```

### Passo 3: Editar Configuração

```bash
sudo nano /etc/nginx/sites-available/voceagenda.app
```

Cole a configuração completa do arquivo `CONFIGURAR_SECURITY_HEADERS_NGINX.md` (seção 4).

### Passo 4: Testar e Reload

```bash
# Testar
sudo nginx -t

# Se OK, reload
sudo systemctl reload nginx
```

### Passo 5: Verificar Headers

```bash
curl -I https://voceagenda.app | grep -i "content-security-policy\|permissions-policy\|strict-transport"
```

---

## ✅ Validação

### Teste 1: Headers Locais

```bash
curl -I https://voceagenda.app
```

**Deve retornar**:
- ✅ content-security-policy
- ✅ permissions-policy
- ✅ strict-transport-security
- ✅ x-frame-options
- ✅ x-content-type-options
- ✅ referrer-policy

### Teste 2: Security Headers Online

Acesse: https://securityheaders.com/?q=voceagenda.app

**Score esperado**: A+ ✅

### Teste 3: SSL Labs

Acesse: https://www.ssllabs.com/ssltest/analyze.html?d=voceagenda.app

**Score esperado**: A+ ✅

### Teste 4: Site Funcional

1. Abra: https://voceagenda.app
2. Teste login
3. Teste criar agendamento
4. Verifique console do navegador (F12) - não deve ter erros de CSP

---

## 🔄 Rollback (Se Necessário)

Se algo der errado:

```bash
# Listar backups
ls -la /etc/nginx/backups/

# Restaurar backup (substitua TIMESTAMP)
sudo cp /etc/nginx/backups/voceagenda.app.backup.TIMESTAMP /etc/nginx/sites-available/voceagenda.app

# Testar
sudo nginx -t

# Reload
sudo systemctl reload nginx
```

---

## 📊 Resultado Esperado

| Teste | Antes | Depois |
|-------|-------|--------|
| Security Headers | B | A+ ✅ |
| SSL Labs | A+ | A+ ✅ |
| Headers Presentes | 5/7 | 7/7 ✅ |

---

## 🐛 Troubleshooting

### Problema: Nginx não recarrega

```bash
# Ver erro
sudo nginx -t

# Ver logs
sudo tail -f /var/log/nginx/error.log
```

**Solução**: Verificar sintaxe do arquivo de configuração

### Problema: Headers não aparecem

```bash
# Verificar configuração ativa
sudo nginx -T | grep "add_header"

# Limpar cache do navegador
# Ctrl + Shift + R (Chrome/Firefox)
```

### Problema: Site não carrega

```bash
# Ver logs
sudo tail -f /var/log/nginx/error.log

# Verificar se Nginx está rodando
sudo systemctl status nginx

# Restart Nginx
sudo systemctl restart nginx
```

### Problema: CSP bloqueia recursos

1. Abrir DevTools (F12)
2. Ver erros no Console
3. Identificar recurso bloqueado
4. Adicionar domínio ao CSP no Nginx
5. Reload Nginx

---

## 📝 Checklist Final

- [ ] Script executado com sucesso
- [ ] Nginx recarregado sem erros
- [ ] Headers presentes no curl
- [ ] Security Headers: A+
- [ ] SSL Labs: A+
- [ ] Site carrega normalmente
- [ ] Login funciona
- [ ] Agendamentos funcionam
- [ ] Sem erros no console do navegador

---

## 🎉 Próximos Passos

Após configurar os security headers, você pode:

1. **Configurações Opcionais no Cloudflare** (ver `MEDIDAS_SEGURANCA_CLOUDFLARE.md`):
   - Always Use HTTPS
   - TLS 1.3
   - Bot Fight Mode
   - Auto Minify

2. **Monitoramento**:
   - Configurar alertas no Cloudflare
   - Monitorar logs do Nginx
   - Verificar Analytics

3. **Otimização**:
   - Configurar cache
   - Otimizar imagens
   - Minificar assets

---

## 📚 Arquivos de Referência

- `CONFIGURAR_SECURITY_HEADERS_NGINX.md` - Guia completo detalhado
- `MEDIDAS_SEGURANCA_CLOUDFLARE.md` - Medidas adicionais de segurança
- `configure-nginx-security.sh` - Script automatizado
- `test-security-headers.sh` - Script de teste

---

**Criado em**: 22/02/2026
**Tempo estimado**: 10-15 minutos
**Complexidade**: Baixa
**Risco**: Baixo (com backup automático)

