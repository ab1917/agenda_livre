# Workflow n8n para Gerenciamento de Conexão do WhatsApp

Este documento descreve como configurar um workflow no n8n para gerenciar a conexão do WhatsApp com a Evolution API.

## Visão Geral do Workflow

Este workflow é responsável por:
1. Receber eventos de conexão da Evolution API
2. Processar QR codes para conexão do WhatsApp
3. Atualizar o status da conexão no Supabase
4. Notificar administradores sobre mudanças de status

## Configuração do Workflow

### 1. Criar um Novo Workflow

1. Acesse o n8n em `https://n8n.ab7digital.com.br/`
2. Clique em "Create new workflow"
3. Nomeie o workflow como "WhatsApp - Gerenciamento de Conexão"

### 2. Configurar o Webhook de Entrada

1. Adicione um nó "Webhook" como trigger
2. Configure o webhook:
   - **Authentication**: None (ou Basic/Header se preferir)
   - **HTTP Method**: POST
   - **Path**: `/evolution-api/connection-status`
   - **Response Mode**: Last Node
3. Salve o nó e copie a URL gerada (será usada para configurar o webhook na Evolution API)

### 3. Adicionar Nó de Switch para Tipos de Eventos

1. Adicione um nó "Switch" após o webhook
2. Configure o nó:
   - **Data Type**: String
   - **Value**: `{{ $json.event }}`
   - **Rules**:
     - **Rule 1**: Equal to: `qr` (para lidar com QR codes)
     - **Rule 2**: Equal to: `connection.update` (para lidar com atualizações de conexão)
     - **Rule 3**: Equal to: `connection.open` (para quando a conexão for estabelecida)

### 4. Configurar o Processamento de QR Code

Para o caso `qr`, adicione os seguintes nós:

#### 4.1. Nó HTTP Request para Salvar QR Code

1. Adicione um nó "HTTP Request"
2. Configure o nó:
   - **Method**: POST
   - **URL**: `https://api.imgbb.com/1/upload`
   - **Authentication**: None
   - **Query Parameters**:
     ```json
     {
       "key": "SUA_CHAVE_IMGBB"
     }
     ```
   - **Request Format**: Form-Data Multipart
   - **Form-Data Fields**:
     ```json
     {
       "image": "={{ $json.qrcode.base64.replace(/^data:image\\/png;base64,/, '') }}"
     }
     ```

#### 4.2. Nó Supabase para Atualizar QR Code

1. Adicione um nó "Supabase"
2. Configure o nó:
   - **Operation**: Update
   - **Table**: whatsapp_connection
   - **Update Key**: instance_name
   - **Data to Update**: 
     ```json
     {
       "qr_code": "={{ $json.data.url }}",
       "status": "qr_ready",
       "updated_at": "={{ $now() }}"
     }
     ```
   - **Additional Fields**: 
     ```json
     {
       "instance_name": "agenda_livre"
     }
     ```

#### 4.3. Nó Send Email para Notificar Administrador

1. Adicione um nó "Send Email"
2. Configure o nó:
   - **From Email**: `noreply@agendalivre.app`
   - **To Email**: `admin@agendalivre.app`
   - **Subject**: `Novo QR Code disponível para conexão do WhatsApp`
   - **Text**: 
     ```
     Um novo QR Code foi gerado para a conexão do WhatsApp da Agenda Livre.
     
     Por favor, acesse o painel administrativo para escanear o QR Code e conectar o WhatsApp.
     
     URL: https://agendalivre.app/admin/whatsapp-connection
     
     Este QR Code expira em aproximadamente 45 segundos.
     ```

### 5. Configurar o Processamento de Atualizações de Conexão

Para o caso `connection.update`, adicione os seguintes nós:

#### 5.1. Nó IF para Verificar o Estado da Conexão

1. Adicione um nó "IF"
2. Configure o nó:
   - **Condition**: `{{ $json.connectionState === "open" }}`

#### 5.2. Nó Supabase para Atualizar Status (Conectado)

1. Adicione um nó "Supabase" para o caso True
2. Configure o nó:
   - **Operation**: Update
   - **Table**: whatsapp_connection
   - **Update Key**: instance_name
   - **Data to Update**: 
     ```json
     {
       "status": "connected",
       "phone_connected": true,
       "phone_number": "={{ $json.phoneNumber || '' }}",
       "last_connected_at": "={{ $now() }}",
       "updated_at": "={{ $now() }}"
     }
     ```
   - **Additional Fields**: 
     ```json
     {
       "instance_name": "agenda_livre"
     }
     ```

#### 5.3. Nó Supabase para Atualizar Status (Desconectado)

1. Adicione um nó "Supabase" para o caso False
2. Configure o nó:
   - **Operation**: Update
   - **Table**: whatsapp_connection
   - **Update Key**: instance_name
   - **Data to Update**: 
     ```json
     {
       "status": "disconnected",
       "phone_connected": false,
       "updated_at": "={{ $now() }}"
     }
     ```
   - **Additional Fields**: 
     ```json
     {
       "instance_name": "agenda_livre"
     }
     ```

#### 5.4. Nó Send Email para Notificar Sobre Desconexão

1. Adicione um nó "Send Email" após o nó Supabase do caso False
2. Configure o nó:
   - **From Email**: `noreply@agendalivre.app`
   - **To Email**: `admin@agendalivre.app`
   - **Subject**: `ALERTA: WhatsApp desconectado`
   - **Text**: 
     ```
     O WhatsApp da Agenda Livre foi desconectado.
     
     Por favor, acesse o painel administrativo para reconectar o WhatsApp.
     
     URL: https://agendalivre.app/admin/whatsapp-connection
     
     Estado atual: {{ $json.connectionState }}
     ```

### 6. Configurar o Processamento de Conexão Estabelecida

Para o caso `connection.open`, adicione os seguintes nós:

#### 6.1. Nó Supabase para Registrar Conexão Bem-sucedida

1. Adicione um nó "Supabase"
2. Configure o nó:
   - **Operation**: Update
   - **Table**: whatsapp_connection
   - **Update Key**: instance_name
   - **Data to Update**: 
     ```json
     {
       "status": "connected",
       "phone_connected": true,
       "phone_number": "={{ $json.phoneNumber || '' }}",
       "last_connected_at": "={{ $now() }}",
       "updated_at": "={{ $now() }}"
     }
     ```
   - **Additional Fields**: 
     ```json
     {
       "instance_name": "agenda_livre"
     }
     ```

#### 6.2. Nó Send Email para Notificar Sobre Conexão Bem-sucedida

1. Adicione um nó "Send Email"
2. Configure o nó:
   - **From Email**: `noreply@agendalivre.app`
   - **To Email**: `admin@agendalivre.app`
   - **Subject**: `WhatsApp conectado com sucesso`
   - **Text**: 
     ```
     O WhatsApp da Agenda Livre foi conectado com sucesso.
     
     Número conectado: {{ $json.phoneNumber || 'Não informado' }}
     
     O sistema está pronto para enviar mensagens automáticas.
     ```

### 7. Adicionar Nó de Resposta Final

1. Adicione um nó "Set" após todos os fluxos
2. Configure o nó:
   - **Keep Only Set**: true
   - **Values to Set**:
     ```json
     {
       "success": true,
       "message": "Evento processado com sucesso"
     }
     ```

### 8. Ativar o Workflow

1. Clique em "Save" para salvar o workflow
2. Ative o workflow clicando no botão "Active"

## Configuração do Webhook na Evolution API

Para que a Evolution API envie eventos para o n8n, configure o webhook:

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/webhook/set" \
  -H "Content-Type: application/json" \
  -H "apikey: SUA_CHAVE_API_EVOLUTION" \
  -d '{
    "instanceName": "agenda_livre",
    "url": "https://n8n.ab7digital.com.br/webhook/evolution-api/connection-status",
    "events": ["qr", "connection.update", "connection.open"]
  }'
```

## Testando o Workflow

1. Verifique se o workflow está ativo no n8n
2. Gere um novo QR code na Evolution API:
   ```bash
   curl -X GET \
     "https://evo.ab7digital.com.br/instance/qrcode/generate/agenda_livre" \
     -H "apikey: SUA_CHAVE_API_EVOLUTION"
   ```
3. Verifique se o webhook é acionado e se o QR code é processado corretamente
4. Escaneie o QR code com o WhatsApp para testar o fluxo completo

## Monitoramento Contínuo

Para garantir que a conexão permaneça ativa, adicione um workflow separado que verifica periodicamente o status da conexão:

1. Crie um novo workflow chamado "WhatsApp - Monitoramento de Conexão"
2. Adicione um nó "Cron" configurado para verificar a cada hora
3. Adicione um nó "HTTP Request" para verificar o status da conexão na Evolution API
4. Adicione lógica para reenviar notificações se a conexão estiver inativa por muito tempo

Este workflow complementar ajudará a manter a conexão do WhatsApp sempre ativa.
