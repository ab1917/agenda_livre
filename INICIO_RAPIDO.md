# ⚡ Início Rápido - Melhorias de Segurança

> Execute em 10-15 minutos e alcance score A+ no Security Headers

---

## 🎯 Objetivo

Elevar score de **B** para **A+** no Security Headers

---

## 🚀 Execução (3 comandos)

```bash
# 1. Copiar script
scp configure-nginx-security.sh root@91.108.124.160:/root/

# 2. Conectar e executar
ssh root@91.108.124.160 "cd /root && chmod +x configure-nginx-security.sh && sudo ./configure-nginx-security.sh"

# 3. Validar
https://securityheaders.com/?q=voceagenda.app
```

**Tempo**: 10-15 minutos
**Resultado**: Score A+ ✅

---

## ✅ O Que o Script Faz

1. Cria backup automático
2. Configura security headers no Nginx
3. Testa configuração
4. Recarrega Nginx
5. Verifica headers

---

## 📊 Resultado

| Antes | Depois |
|-------|--------|
| Score B | Score A+ ✅ |
| 5/7 headers | 7/7 headers ✅ |

---

## 🔄 Rollback (se necessário)

```bash
ls -la /etc/nginx/backups/
sudo cp /etc/nginx/backups/voceagenda.app.backup.TIMESTAMP /etc/nginx/sites-available/voceagenda.app
sudo nginx -t && sudo systemctl reload nginx
```

---

## 📚 Documentação Completa

- **README_MELHORIAS_SEGURANCA.md** - Visão geral
- **GUIA_RAPIDO_SECURITY_HEADERS.md** - Guia detalhado
- **INDEX_MELHORIAS_SEGURANCA.md** - Índice completo

---

## ✅ Checklist

- [ ] Executar script
- [ ] Verificar Security Headers online
- [ ] Testar site funcional
- [ ] Validar login e agendamentos

---

**Pronto! É só executar.** 🚀

