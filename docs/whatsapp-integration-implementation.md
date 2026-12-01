# Guia de Implementação da Integração WhatsApp

Este guia explica como implementar a integração completa do WhatsApp com o sistema Agenda Livre, utilizando Evolution API, n8n e Supabase.

## Visão Geral da Implementação

A implementação da integração WhatsApp envolve os seguintes componentes:

1. **Evolution API**: Responsável pela conexão com o WhatsApp e envio/recebimento de mensagens
2. **n8n**: Orquestrador que gerencia os fluxos de trabalho para conexão e envio de mensagens
3. **Supabase**: Armazena dados de clientes, agendamentos e logs de automação
4. **Interface de Administração**: Permite ao administrador conectar o WhatsApp e monitorar o status

## Passo 1: Configuração do Supabase

### 1.1 Executar a Migração para Criar as Tabelas Necessárias

Execute o script SQL de migração para criar a tabela de conexão do WhatsApp:

```bash
cd /www/wwwroot/agenda_livre
supabase db push --db-url=sua_url_supabase migrations/20250612_whatsapp_connection_table.sql
```

### 1.2 Implantar a Função Edge para Regeneração de QR Code

```bash
cd /www/wwwroot/agenda_livre
supabase functions deploy regenerate-whatsapp-qr --project-ref=seu_ref_id
```

### 1.3 Configurar Variáveis de Ambiente para a Função Edge

```bash
supabase secrets set EVOLUTION_API_URL=https://evo.ab7digital.com.br
supabase secrets set EVOLUTION_API_KEY=sua_chave_api_evolution
```

## Passo 2: Configuração da Evolution API

### 2.1 Instalar e Configurar a Evolution API

Siga as instruções detalhadas no documento `evolution-api-setup.md` para instalar e configurar a Evolution API em seu servidor.

### 2.2 Criar uma Instância para o Agenda Livre

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/instance/create" \
  -H "Content-Type: application/json" \
  -H "apikey: SUA_CHAVE_API_EVOLUTION" \
  -d '{
    "instanceName": "agenda_livre",
    "token": "token_seguro_para_esta_instancia",
    "qrcode": true,
    "webhook": "https://n8n.ab7digital.com.br/webhook/evolution-api/connection-status"
  }'
```

### 2.3 Configurar o Webhook para Eventos de Conexão

Execute o script para configurar o webhook:

```bash
cd /www/wwwroot/agenda_livre
export EVOLUTION_API_KEY=sua_chave_api_evolution
bash scripts/setup-evolution-webhook.sh
```

## Passo 3: Configuração do n8n

### 3.1 Instalar e Configurar o n8n

Siga as instruções detalhadas no documento `n8n-workflow-setup.md` para instalar e configurar o n8n em seu servidor.

### 3.2 Criar o Workflow de Gerenciamento de Conexão

1. Acesse o n8n em `https://n8n.ab7digital.com.br/`
2. Importe ou crie manualmente o workflow seguindo as instruções em `n8n-whatsapp-connection-workflow.md`
3. Ative o workflow

## Passo 4: Integração com o Frontend

### 4.1 Adicionar o Componente de Conexão do WhatsApp ao Painel de Administração

1. Certifique-se de que o componente `WhatsAppConnection.tsx` está na pasta correta
2. Adicione a rota para o componente no arquivo de rotas:

```typescript
// src/App.tsx ou arquivo de rotas equivalente
import WhatsAppConnection from './components/admin/WhatsAppConnection';

// ...

<Route path="/admin/whatsapp-connection" element={<WhatsAppConnection />} />

// ...
```

### 4.2 Adicionar Link para a Página de Conexão no Menu de Administração

```typescript
// Exemplo de adição ao menu de administração
<MenuItem 
  icon={<MessageIcon />} 
  to="/admin/whatsapp-connection"
>
  Conexão WhatsApp
</MenuItem>
```

## Passo 5: Teste da Conexão

### 5.1 Acessar a Página de Conexão do WhatsApp

1. Faça login como administrador
2. Navegue até `/admin/whatsapp-connection`
3. Clique em "Gerar QR Code"

### 5.2 Conectar o WhatsApp

1. Abra o WhatsApp no smartphone do negócio
2. Vá em Configurações > Dispositivos Conectados > Conectar um Dispositivo
3. Escaneie o QR code exibido na tela
4. Aguarde a confirmação de conexão

### 5.3 Verificar o Status da Conexão

1. Verifique se o status na página de administração mudou para "Conectado"
2. Verifique os logs no n8n para confirmar que os eventos foram recebidos
3. Verifique a tabela `whatsapp_connection` no Supabase para confirmar que o status foi atualizado

## Passo 6: Teste de Envio de Mensagem

### 6.1 Enviar uma Mensagem de Teste

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/message/sendText/agenda_livre" \
  -H "Content-Type: application/json" \
  -H "apikey: SUA_CHAVE_API_EVOLUTION" \
  -d '{
    "number": "5511999999999",
    "options": {
      "delay": 1200
    },
    "textMessage": {
      "text": "Teste de conexão do WhatsApp da Agenda Livre"
    }
  }'
```

### 6.2 Verificar o Recebimento da Mensagem

Verifique se a mensagem foi recebida no número de telefone especificado.

## Passo 7: Monitoramento e Manutenção

### 7.1 Monitorar o Status da Conexão

- Configure alertas para notificar quando a conexão for perdida
- Verifique regularmente os logs de atividade no Supabase
- Implemente um workflow de monitoramento no n8n para verificar periodicamente o status da conexão

### 7.2 Lidar com Reconexões

- Se a conexão for perdida, acesse a página de conexão e gere um novo QR code
- Escaneie o QR code com o WhatsApp do negócio para restabelecer a conexão
- Verifique se o status foi atualizado para "Conectado"

## Próximos Passos

Após conectar o WhatsApp do negócio, você pode:

1. Configurar os fluxos de envio de mensagens de confirmação
2. Configurar os fluxos de envio de lembretes
3. Implementar o processamento de respostas dos clientes

## Solução de Problemas

### QR Code não é gerado

- Verifique se a Evolution API está em execução
- Verifique se a chave API está correta
- Verifique os logs da Evolution API para identificar erros

### Conexão é perdida frequentemente

- Verifique se o smartphone com o WhatsApp está sempre conectado à internet
- Verifique se o WhatsApp não está sendo usado em outro dispositivo
- Verifique se não há restrições de bateria ou energia que possam afetar o aplicativo WhatsApp

### Mensagens não são enviadas

- Verifique se o status da conexão está como "Conectado"
- Verifique se o número de telefone está no formato correto (com código do país)
- Verifique os logs da Evolution API para identificar erros de envio
