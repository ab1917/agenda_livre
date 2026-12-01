# Correções do Sistema WhatsApp - Agenda Livre

## Problema Identificado

O sistema apresentava inconsistências entre o status das instâncias WhatsApp no Supabase e sua existência real na Evolution API, causando:

- Erro 404 ao tentar obter QR Code
- Instâncias "órfãs" no banco de dados
- Falhas na sincronização de estados
- Experiência ruim para o usuário

## Correções Implementadas

### 1. Melhorias no `evolutionApiProxy.ts`

**Novas funcionalidades:**
- ✅ Função `cleanOrphanInstance()` para limpar instâncias órfãs
- ✅ Tratamento de erro 404 no método `getQRCode()`
- ✅ Marcação automática de instâncias como `error` quando não encontradas

**Localização:** `/src/utils/evolutionApiProxy.ts`

### 2. Melhorias no `whatsappInstanceManager.ts`

**Novas funcionalidades:**
- ✅ Função `checkInstanceSync()` para verificar sincronização
- ✅ Função `recoverInstance()` para recuperação automática
- ✅ Validação de sincronização antes de obter QR Code
- ✅ Recuperação automática de instâncias dessincronizadas

**Localização:** `/src/utils/whatsappInstanceManager.ts`

### 3. Melhorias no Fluxo n8n

**Novos nós adicionados:**
- ✅ `Validate Instance Exists` - Valida existência da instância na Evolution API
- ✅ `Check Instance Response` - Verifica resposta da validação
- ✅ `Clean Orphan Instance` - Limpa instâncias órfãs automaticamente
- ✅ `Send QR Email` - Envia QR Code por email (estava faltante)

**Melhorias no fluxo:**
- ✅ Validação de instância antes de gerar QR Code
- ✅ Limpeza automática de instâncias órfãs
- ✅ Envio de email com QR Code
- ✅ Tratamento de erros mais robusto

**Localização:** `/n8n/whatsapp_connection_workflow_multi_client.json`

## Como Testar as Correções

### 1. Teste Automático

```bash
# Instalar dependências (se necessário)
npm install @supabase/supabase-js axios

# Configurar variáveis de ambiente
export SUPABASE_URL="sua-url-supabase"
export SUPABASE_ANON_KEY="sua-chave-anonima"
export EVOLUTION_API_URL="sua-url-evolution-api"
export EVOLUTION_API_KEY="sua-chave-evolution-api"

# Executar teste geral
node test-whatsapp-fixes.js

# Executar teste específico para uma instância
node test-whatsapp-fixes.js nome-da-instancia
```

### 2. Teste Manual

1. **Acesse o módulo WhatsApp:**
   - Vá para `/dashboard/whatsapp` ou `/dashboard/automation`
   - Clique em "Gerar QR Code"

2. **Verifique o comportamento:**
   - ✅ Se a instância existir: QR Code deve ser gerado normalmente
   - ✅ Se a instância não existir: Deve ser recriada automaticamente
   - ✅ Se houver erro: Status deve ser marcado como `error` no banco

3. **Verifique o email:**
   - ✅ Email com QR Code deve ser enviado automaticamente
   - ✅ QR Code deve estar visível na mensagem

## Fluxo de Funcionamento Corrigido

```mermaid
graph TD
    A[Usuário clica "Gerar QR Code"] --> B[Verificar instância no Supabase]
    B --> C[Verificar instância na Evolution API]
    C --> D{Instância existe?}
    D -->|Sim| E[Gerar QR Code]
    D -->|Não| F[Tentar recriar instância]
    F --> G{Recriação bem-sucedida?}
    G -->|Sim| E
    G -->|Não| H[Marcar como erro]
    E --> I[Upload para ImgBB]
    I --> J[Atualizar Supabase]
    J --> K[Enviar email]
    H --> L[Notificar usuário]
```

## Monitoramento e Logs

### Logs no Frontend
- Erros são logados no console do navegador
- Notificações são exibidas para o usuário

### Logs no n8n
- Cada nó possui logs detalhados
- Erros são capturados e tratados

### Logs no Supabase
- Status das instâncias é atualizado em tempo real
- Campo `error_message` contém detalhes dos erros
- Campo `updated_at` mostra última modificação

## Estrutura do Banco de Dados

### Tabela `whatsapp_connection`

```sql
-- Campos principais
instance_name VARCHAR -- Nome único da instância
status VARCHAR -- 'qr_ready', 'connected', 'disconnected', 'error'
qr_code TEXT -- QR Code em base64 ou URL
error_message TEXT -- Mensagem de erro (quando status = 'error')
updated_at TIMESTAMP -- Última atualização
```

### Status Possíveis

- `qr_ready` - QR Code gerado e pronto para escaneamento
- `connected` - WhatsApp conectado com sucesso
- `disconnected` - WhatsApp desconectado
- `error` - Erro na instância (órfã ou falha)

## Resolução de Problemas

### Problema: QR Code não aparece

**Possíveis causas:**
1. Instância órfã no banco de dados
2. Evolution API indisponível
3. Credenciais inválidas

**Solução:**
1. Execute o teste: `node test-whatsapp-fixes.js`
2. Verifique os logs no n8n
3. Verifique as credenciais da Evolution API

### Problema: Email não é enviado

**Possíveis causas:**
1. Credenciais SMTP não configuradas
2. Nó "Send QR Email" desabilitado
3. Email do profissional não encontrado

**Solução:**
1. Verifique as credenciais SMTP no n8n
2. Verifique se o nó está ativo no fluxo
3. Verifique se o email está cadastrado no perfil

### Problema: Instâncias órfãs

**Identificação:**
```sql
-- Buscar instâncias com status qr_ready há mais de 1 hora
SELECT * FROM whatsapp_connection 
WHERE status = 'qr_ready' 
AND updated_at < NOW() - INTERVAL '1 hour';
```

**Solução automática:**
As correções implementadas limpam automaticamente instâncias órfãs.

**Solução manual:**
```sql
-- Marcar como erro
UPDATE whatsapp_connection 
SET status = 'error', 
    error_message = 'Limpeza manual - instância órfã',
    updated_at = NOW()
WHERE instance_name = 'nome-da-instancia';
```

## Próximos Passos

1. **Monitoramento:** Implementar alertas para instâncias órfãs
2. **Otimização:** Reduzir tempo de timeout nas requisições
3. **Interface:** Melhorar feedback visual para o usuário
4. **Logs:** Implementar sistema de logs centralizado

## Contato

Para dúvidas ou problemas relacionados a essas correções, consulte:
- Logs do n8n
- Console do navegador
- Tabela `whatsapp_connection` no Supabase
- Execute o script de teste: `test-whatsapp-fixes.js`