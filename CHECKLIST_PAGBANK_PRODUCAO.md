# ✅ Checklist: PagBank em Produção

## 🎯 Objetivo
Colocar o módulo de pagamentos PagBank em produção para que os profissionais possam receber pagamentos de seus clientes.

---

## 📋 Pré-requisitos

### 1. Conta PagBank Developer
- [ ] Criar conta em https://dev.pagbank.com.br
- [ ] Verificar identidade (CPF/CNPJ)
- [ ] Ativar modo produção
- [ ] Obter credenciais de produção:
  - [ ] Client ID
  - [ ] Client Secret

### 2. Configuração no Painel PagBank
- [ ] Criar aplicação no painel
- [ ] Configurar Redirect URI: `https://voceagenda.app/app/pagbank/callback`
- [ ] Configurar Webhook URL: `https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/pagbank-webhook`
- [ ] Selecionar scopes:
  - [ ] `payments.create`
  - [ ] `payments.read`
  - [ ] `payments.refund`
- [ ] Ativar eventos de webhook:
  - [ ] `CHARGE.PAID`
  - [ ] `CHARGE.AUTHORIZED`
  - [ ] `CHARGE.DECLINED`
  - [ ] `CHARGE.CANCELLED`
  - [ ] `CHARGE.REFUNDED`

---

## ⚙️ Configuração do Supabase

### 1. Variáveis de Ambiente (Edge Functions)
Acessar: Supabase Dashboard → Project Settings → Edge Functions → Secrets

- [ ] `PAGBANK_CLIENT_ID` = seu_client_id_producao
- [ ] `PAGBANK_CLIENT_SECRET` = seu_client_secret_producao
- [ ] `PAGBANK_SANDBOX` = false
- [ ] `APP_URL` = https://voceagenda.app
- [ ] `SUPABASE_URL` = https://dxurcwpunwrzispdckdh.supabase.co
- [ ] `SUPABASE_SERVICE_ROLE_KEY` = (já configurado)
- [ ] `N8N_URL` = https://n8n.ab7digital.com.br
- [ ] `N8N_API_KEY` = (já configurado)

### 2. Deploy das Edge Functions
```bash
# Fazer deploy das funções
supabase functions deploy pagbank-oauth --project-ref dxurcwpunwrzispdckdh
supabase functions deploy pagbank-payment --project-ref dxurcwpunwrzispdckdh
supabase functions deploy pagbank-webhook --project-ref dxurcwpunwrzispdckdh
```

- [ ] Deploy de `pagbank-oauth`
- [ ] Deploy de `pagbank-payment`
- [ ] Deploy de `pagbank-webhook`
- [ ] Verificar logs de deploy (sem erros)

### 3. Verificar Estrutura do Banco
```sql
-- Verificar se a tabela payment_settings existe
SELECT * FROM payment_settings LIMIT 1;

-- Verificar se a tabela payments existe
SELECT * FROM payments LIMIT 1;

-- Verificar colunas necessárias
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'payment_settings'
ORDER BY ordinal_position;
```

- [ ] Tabela `payment_settings` existe
- [ ] Tabela `payments` existe
- [ ] Colunas OAuth estão presentes:
  - [ ] `mp_user_id`
  - [ ] `mp_connected`
  - [ ] `mp_token_expires_at`
  - [ ] `mp_refresh_token`

---

## 🧪 Testes em Sandbox

### 1. Configurar Sandbox Temporariamente
- [ ] Alterar `PAGBANK_SANDBOX` = true
- [ ] Usar credenciais de sandbox
- [ ] Fazer deploy das funções

### 2. Testar Fluxo Completo
- [ ] Conectar conta PagBank (OAuth)
  - [ ] Acessar `/app/settings/payment`
  - [ ] Clicar em "Conectar com PagBank"
  - [ ] Autorizar no PagBank
  - [ ] Verificar se token foi salvo no banco
- [ ] Criar pagamento PIX
  - [ ] Acessar página de agendamento público
  - [ ] Preencher formulário
  - [ ] Selecionar PIX
  - [ ] Verificar se QR Code foi gerado
  - [ ] Verificar registro na tabela `payments`
- [ ] Simular webhook de pagamento aprovado
  ```bash
  curl -X POST https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/pagbank-webhook \
    -H "Content-Type: application/json" \
    -d '{
      "reference_id": "uuid-do-pagamento",
      "charges": [{"status": "PAID"}]
    }'
  ```
  - [ ] Verificar se status mudou para `approved`
  - [ ] Verificar se agendamento foi confirmado
  - [ ] Verificar se WhatsApp foi enviado

### 3. Testar Cartão de Crédito
- [ ] Criar pagamento com cartão
- [ ] Verificar se link de pagamento foi gerado
- [ ] Acessar link e preencher dados do cartão de teste
- [ ] Verificar webhook de aprovação

---

## 🚀 Deploy em Produção

### 1. Voltar para Produção
- [ ] Alterar `PAGBANK_SANDBOX` = false
- [ ] Usar credenciais de produção
- [ ] Fazer deploy das funções

### 2. Build e Deploy do Frontend
```bash
# Build da aplicação
npm run build

# Reiniciar PM2
pm2 restart agenda_livre
```

- [ ] Build sem erros
- [ ] PM2 reiniciado
- [ ] Aplicação acessível em https://voceagenda.app

### 3. Verificar Integração
- [ ] Acessar página de configurações de pagamento
- [ ] Botão "Conectar com PagBank" visível
- [ ] Clicar e verificar redirecionamento para PagBank
- [ ] Verificar se URL de callback está correta

---

## 👥 Onboarding de Profissionais

### 1. Documentação para Profissionais
- [ ] Criar tutorial em `/app/tutorials`
- [ ] Adicionar vídeo explicativo (opcional)
- [ ] Criar FAQ sobre PagBank

### 2. Comunicação
- [ ] Enviar email para profissionais cadastrados
- [ ] Criar post no blog sobre a novidade
- [ ] Atualizar página de integrações

### 3. Suporte
- [ ] Preparar equipe de suporte
- [ ] Criar scripts de troubleshooting
- [ ] Monitorar primeiros onboardings

---

## 📊 Monitoramento

### 1. Configurar Alertas
- [ ] Alerta para erros nas Edge Functions
- [ ] Alerta para webhooks falhando
- [ ] Alerta para tokens expirados

### 2. Dashboard de Métricas
```sql
-- Query para monitorar transações
SELECT 
  DATE(created_at) as data,
  COUNT(*) as total_transacoes,
  COUNT(*) FILTER (WHERE status = 'approved') as aprovadas,
  COUNT(*) FILTER (WHERE status = 'rejected') as rejeitadas,
  SUM(amount) FILTER (WHERE status = 'approved') as valor_total
FROM payments
WHERE provider = 'pagbank'
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY data DESC;
```

- [ ] Criar dashboard no Supabase
- [ ] Monitorar taxa de aprovação
- [ ] Monitorar tempo de resposta das APIs

### 3. Logs
```bash
# Monitorar logs em tempo real
supabase functions logs pagbank-payment --project-ref dxurcwpunwrzispdckdh --tail
supabase functions logs pagbank-webhook --project-ref dxurcwpunwrzispdckdh --tail
```

- [ ] Configurar retenção de logs
- [ ] Criar alertas para erros críticos

---

## 🔒 Segurança

### 1. Validações
- [ ] Validar assinatura dos webhooks (TODO)
- [ ] Implementar rate limiting
- [ ] Adicionar CAPTCHA no checkout (opcional)

### 2. Compliance
- [ ] Verificar conformidade com PCI DSS
- [ ] Atualizar Política de Privacidade
- [ ] Atualizar Termos de Uso
- [ ] Adicionar informações sobre LGPD

### 3. Backup
- [ ] Configurar backup automático do banco
- [ ] Testar restauração de backup
- [ ] Documentar procedimento de rollback

---

## 📈 Melhorias Futuras

### Curto Prazo (1-2 semanas)
- [ ] Implementar refresh token automático
- [ ] Adicionar página de transações para profissionais
- [ ] Criar relatório de vendas

### Médio Prazo (1 mês)
- [ ] Implementar split de pagamento (comissão da plataforma)
- [ ] Adicionar suporte a parcelamento
- [ ] Criar dashboard financeiro completo

### Longo Prazo (3 meses)
- [ ] Adicionar suporte a boleto
- [ ] Implementar assinaturas recorrentes
- [ ] Criar sistema de cupons de desconto

---

## 🆘 Troubleshooting

### Problemas Comuns

#### 1. "PagBank não configurado"
**Causa**: Profissional não conectou conta  
**Solução**: Orientar a ir em Configurações → Pagamentos → Conectar com PagBank

#### 2. "Token expirado"
**Causa**: Access token OAuth expirou  
**Solução**: Reconectar conta ou implementar refresh token

#### 3. Webhook não chega
**Causa**: URL incorreta ou firewall bloqueando  
**Solução**: 
- Verificar URL no painel PagBank
- Testar manualmente com curl
- Verificar logs do Supabase

#### 4. QR Code não gera
**Causa**: Erro na API ou resposta inesperada  
**Solução**:
- Verificar logs da Edge Function
- Validar payload enviado
- Testar com Postman

---

## ✅ Checklist Final

### Antes de Anunciar
- [ ] Todos os testes passaram
- [ ] Documentação completa
- [ ] Equipe de suporte treinada
- [ ] Monitoramento configurado
- [ ] Backup testado

### Após Lançamento
- [ ] Monitorar primeiras 24h intensivamente
- [ ] Coletar feedback dos primeiros usuários
- [ ] Ajustar conforme necessário
- [ ] Documentar lições aprendidas

---

## 📞 Contatos Importantes

- **Suporte PagBank**: https://dev.pagbank.com.br/support
- **Documentação**: https://dev.pagbank.com.br/reference
- **Status da API**: https://status.pagbank.com.br

---

**Data de Criação**: 02/03/2026  
**Última Atualização**: 02/03/2026  
**Responsável**: AB7DIGITAL  
**Status**: ⏳ Aguardando Implementação
