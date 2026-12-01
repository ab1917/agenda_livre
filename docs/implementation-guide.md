# Guia de Implementação - Sistema Multi-Cliente WhatsApp

## 📋 Pré-requisitos

- Evolution API configurada e funcionando
- n8n instalado e configurado
- Supabase configurado
- Conta ImgBB para upload de QR codes
- Servidor SMTP para envio de emails

## 🚀 Passo a Passo da Implementação

### 1. Configurar Variáveis de Ambiente

Adicione ao seu arquivo `.env`:

```env
# Evolution API
EVOLUTION_API_URL=https://sua-evolution-api.com
EVOLUTION_API_KEY=sua-chave-evolution-api

# n8n Webhook
N8N_WEBHOOK_URL=https://seu-n8n.com/webhook

# ImgBB para upload de QR codes
IMGBB_API_KEY=sua-chave-imgbb

# Email
ADMIN_EMAIL=admin@agendalivre.app
```

### 2. Executar Migrações do Banco

```bash
# Aplicar migração da tabela automation_logs
supabase db push

# Ou se usando CLI local
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/migrations/20250615000000_create_automation_logs_table.sql
```

### 3. Configurar n8n

#### A. Importar o Workflow

1. Acesse seu n8n
2. Vá em **Workflows** → **Import from File**
3. Selecione o arquivo `n8n/whatsapp_connection_workflow_multi_client.json`
4. Clique em **Import**

#### B. Configurar Credenciais

**Supabase API:**
```
Host: https://seu-projeto.supabase.co
Service Role Key: sua-service-role-key
```

**SMTP:**
```
Host: seu-servidor-smtp.com
Port: 587
User: seu-usuario-smtp
Password: sua-senha-smtp
Secure: true
```

#### C. Ativar o Workflow

1. Abra o workflow importado
2. Clique em **Active** no canto superior direito
3. Copie a URL do webhook gerada

### 4. Configurar Evolution API

#### A. Webhook Global (Opcional)

Se quiser um webhook global como fallback:

```bash
curl -X POST "https://sua-evolution-api.com/webhook/set/global" \
  -H "Content-Type: application/json" \
  -H "apikey: sua-chave-evolution-api" \
  -d '{
    "url": "https://seu-n8n.com/webhook/evolution-api/connection-status/global",
    "webhook_by_events": false,
    "webhook_base64": false,
    "events": [
      "APPLICATION_STARTUP",
      "QRCODE_UPDATED", 
      "CONNECTION_UPDATE",
      "MESSAGES_UPSERT"
    ]
  }'
```

### 5. Testar o Sistema

#### A. Criar um Profissional de Teste

1. Acesse a aplicação
2. Registre um novo profissional
3. Verifique se a instância WhatsApp foi criada automaticamente

#### B. Verificar Logs

```sql
-- Verificar se a instância foi criada
SELECT * FROM whatsapp_connection 
WHERE professional_id = 'id-do-profissional';

-- Verificar logs de automação
SELECT * FROM automation_logs 
WHERE professional_id = 'id-do-profissional'
ORDER BY created_at DESC;
```

#### C. Testar Conexão WhatsApp

1. Acesse a aba "Conexão" no painel do profissional
2. Escaneie o QR code com WhatsApp
3. Verifique se o status muda para "Conectado"
4. Confirme se o email de confirmação foi enviado

### 6. Monitoramento

#### A. Dashboard de Instâncias

Crie uma query para monitorar todas as instâncias:

```sql
SELECT 
  wc.instance_name,
  p.name as professional_name,
  p.email as professional_email,
  wc.status,
  wc.phone_number,
  wc.connected_at,
  wc.updated_at
FROM whatsapp_connection wc
JOIN professionals p ON wc.professional_id = p.id
ORDER BY wc.updated_at DESC;
```

#### B. Logs de Eventos

```sql
SELECT 
  al.instance_name,
  al.event_type,
  al.status,
  al.created_at,
  p.name as professional_name
FROM automation_logs al
JOIN professionals p ON al.professional_id = p.id
WHERE al.created_at >= NOW() - INTERVAL '24 hours'
ORDER BY al.created_at DESC;
```

### 7. Troubleshooting

#### A. Instância não criada automaticamente

**Verificar:**
1. Logs do console no navegador
2. Variáveis de ambiente configuradas
3. Evolution API acessível
4. Permissões do Supabase

**Solução:**
```javascript
// Criar instância manualmente
const result = await WhatsAppInstanceManager.createInstance({
  professionalId: 'id-do-profissional',
  professionalName: 'Nome do Profissional',
  professionalEmail: 'email@exemplo.com'
});
console.log(result);
```

#### B. Webhook não recebendo eventos

**Verificar:**
1. URL do webhook no n8n
2. Webhook configurado na instância Evolution API
3. Firewall/proxy bloqueando requisições

**Testar webhook:**
```bash
curl -X POST "https://seu-n8n.com/webhook/evolution-api/connection-status/prof_123" \
  -H "Content-Type: application/json" \
  -d '{
    "event": "QRCODE_UPDATED",
    "data": {
      "qrcode": {
        "base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
      }
    }
  }'
```

#### C. QR Code não aparecendo

**Verificar:**
1. ImgBB API key configurada
2. QR code sendo gerado pela Evolution API
3. Upload para ImgBB funcionando

**Solução alternativa:**
```javascript
// Buscar QR code diretamente
const qrCode = await WhatsAppInstanceManager.getQRCode('prof_123');
console.log(qrCode);
```

### 8. Otimizações

#### A. Cache de QR Codes

```javascript
// Implementar cache Redis para QR codes
const redis = new Redis(process.env.REDIS_URL);

static async getQRCodeCached(instanceName: string): Promise<string | null> {
  const cached = await redis.get(`qr:${instanceName}`);
  if (cached) return cached;
  
  const qrCode = await this.getQRCode(instanceName);
  if (qrCode) {
    await redis.setex(`qr:${instanceName}`, 300, qrCode); // 5 min cache
  }
  
  return qrCode;
}
```

#### B. Retry Logic

```javascript
// Implementar retry para criação de instâncias
static async createInstanceWithRetry(params: CreateInstanceParams, maxRetries = 3): Promise<CreateInstanceResult> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await this.createInstance(params);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

#### C. Health Check

```javascript
// Verificar saúde de todas as instâncias
static async healthCheckAll(): Promise<HealthCheckResult[]> {
  const connections = await supabase
    .from('whatsapp_connection')
    .select('instance_name, professional_id')
    .eq('status', 'connected');
    
  const results = [];
  for (const conn of connections.data || []) {
    const status = await this.checkConnectionStatus(conn.instance_name);
    results.push({
      instanceName: conn.instance_name,
      professionalId: conn.professional_id,
      status
    });
  }
  
  return results;
}
```

## 🎯 Próximos Passos

1. **Implementar Dashboard Admin**: Painel para monitorar todas as instâncias
2. **Alertas Automáticos**: Notificações quando instâncias ficam offline
3. **Backup de Configurações**: Sistema de backup das configurações de webhook
4. **Rate Limiting**: Controle de taxa para criação de instâncias
5. **Métricas**: Coleta de métricas de uso e performance

## 📞 Suporte

Em caso de dúvidas ou problemas:

1. Verifique os logs do n8n
2. Consulte os logs da Evolution API
3. Verifique a tabela `automation_logs` no Supabase
4. Teste os endpoints manualmente com curl/Postman

---

**Implementação concluída com sucesso!** 🎉

Cada profissional agora tem sua própria instância WhatsApp isolada e automação personalizada.