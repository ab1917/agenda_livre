# Processamento de Respostas do WhatsApp

Este documento descreve como implementar o processamento de respostas dos clientes via WhatsApp na integração com o Agenda Livre.

## Visão Geral do Processo

Quando um cliente responde a uma mensagem de confirmação ou lembrete, a Evolution API recebe essa mensagem e a encaminha para o n8n via webhook. O n8n então processa a resposta e executa a ação apropriada com base no conteúdo da mensagem.

## Tipos de Respostas dos Clientes

Os clientes podem responder de três formas principais:

1. **CONFIRMAR** - O cliente confirma o agendamento
2. **REAGENDAR** - O cliente deseja alterar a data/hora do agendamento
3. **CANCELAR** - O cliente deseja cancelar o agendamento

## Implementação no n8n

Para processar essas respostas, precisamos criar um workflow específico no n8n. Abaixo está a estrutura sugerida para esse workflow:

### 1. Configuração do Webhook para Receber Mensagens

A Evolution API deve ser configurada para enviar eventos de mensagens recebidas para um webhook no n8n:

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/webhook/set" \
  -H "Content-Type: application/json" \
  -H "apikey: SUA_CHAVE_API_EVOLUTION" \
  -d '{
    "instanceName": "agenda_livre",
    "url": "https://n8n.ab7digital.com.br/webhook/evolution-api/message-received",
    "events": ["messages.upsert"]
  }'
```

### 2. Estrutura do Workflow de Processamento de Respostas

#### Nó de Webhook
- Configurar para receber eventos da Evolution API no endpoint `/evolution-api/message-received`
- Filtrar apenas mensagens recebidas (não enviadas pelo sistema)

#### Nó de Processamento de Mensagem
- Extrair o número de telefone do remetente
- Extrair o conteúdo da mensagem
- Normalizar o texto (converter para maiúsculas, remover acentos, etc.)

#### Nó de Consulta ao Supabase
- Buscar o agendamento mais recente associado ao número de telefone
- Verificar se o agendamento está pendente de confirmação

#### Nó de Switch para Tipo de Resposta
- Verificar se a mensagem contém "CONFIRMAR", "REAGENDAR" ou "CANCELAR"
- Direcionar para o fluxo apropriado com base no conteúdo

#### Fluxo de Confirmação
- Atualizar o status do agendamento para "confirmado" no Supabase
- Registrar a confirmação nos logs de automação
- Enviar mensagem de agradecimento ao cliente

#### Fluxo de Reagendamento
- Marcar o agendamento como "pendente de reagendamento" no Supabase
- Registrar a solicitação nos logs de automação
- Enviar mensagem com link para a página de reagendamento
- Notificar o profissional sobre a solicitação

#### Fluxo de Cancelamento
- Atualizar o status do agendamento para "cancelado" no Supabase
- Registrar o cancelamento nos logs de automação
- Enviar mensagem de confirmação do cancelamento
- Notificar o profissional sobre o cancelamento

#### Fluxo de Resposta Não Reconhecida
- Enviar mensagem informando que a resposta não foi reconhecida
- Sugerir as opções válidas (CONFIRMAR, REAGENDAR, CANCELAR)

## Exemplo de Código para o Nó de Processamento de Mensagem

```javascript
// Verificar se é uma mensagem recebida (não enviada pelo sistema)
if ($input.json.key && $input.json.key.fromMe === false) {
  // Extrair número de telefone (remover prefixo @c.us)
  const phoneNumber = $input.json.key.remoteJid.replace('@c.us', '');
  
  // Extrair conteúdo da mensagem
  const messageContent = $input.json.message?.conversation || 
                         $input.json.message?.extendedTextMessage?.text || '';
  
  // Normalizar texto
  const normalizedMessage = messageContent.toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  
  // Identificar tipo de resposta
  let responseType = 'unknown';
  
  if (normalizedMessage.includes('CONFIRMAR') || normalizedMessage === 'SIM' || normalizedMessage === '1') {
    responseType = 'confirm';
  } else if (normalizedMessage.includes('REAGENDAR') || normalizedMessage.includes('REMARCAR')) {
    responseType = 'reschedule';
  } else if (normalizedMessage.includes('CANCELAR') || normalizedMessage === 'NAO' || normalizedMessage === 'NÃO' || normalizedMessage === '2') {
    responseType = 'cancel';
  }
  
  return {
    json: {
      phoneNumber,
      originalMessage: messageContent,
      normalizedMessage,
      responseType,
      timestamp: new Date().toISOString()
    }
  };
} else {
  // Não é uma mensagem recebida ou não contém os dados esperados
  return {
    json: {
      skip: true,
      reason: 'Not an incoming message or missing required data'
    }
  };
}
```

## Exemplo de Código para o Nó de Consulta ao Supabase

```javascript
// Formatar número de telefone para o formato armazenado no Supabase
let phoneNumber = $input.json.phoneNumber;
if (phoneNumber.startsWith('55')) {
  phoneNumber = phoneNumber.substring(2);
}

// Consulta SQL para buscar o agendamento mais recente
const query = `
  SELECT a.* 
  FROM appointments a
  WHERE a.client_phone LIKE '%${phoneNumber}%'
  AND a.start_time > NOW()
  AND a.status != 'cancelled'
  ORDER BY a.start_time ASC
  LIMIT 1
`;

// Retornar a consulta para o nó Supabase executar
return {
  json: {
    query,
    phoneNumber: $input.json.phoneNumber,
    responseType: $input.json.responseType,
    originalMessage: $input.json.originalMessage
  }
};
```

## Mensagens de Resposta para o Cliente

### Confirmação

```
Obrigado por confirmar seu agendamento, [Nome do Cliente]!

📅 Data: [Data Formatada]
⏰ Horário: [Hora Formatada]
👨‍⚕️ Profissional: [Nome do Profissional]
🏢 Serviço: [Nome do Serviço]

Estamos ansiosos para recebê-lo(a)!
```

### Reagendamento

```
Entendemos que você deseja reagendar seu horário.

Para escolher uma nova data e horário, acesse o link abaixo:
[Link para Reagendamento]

Ou entre em contato diretamente pelo telefone: [Telefone do Estabelecimento]

Seu agendamento atual permanece válido até que você confirme uma nova data.
```

### Cancelamento

```
Seu agendamento foi cancelado conforme solicitado.

Se desejar reagendar, você pode fazer isso a qualquer momento através do nosso site ou aplicativo:
[Link do Site]

Agradecemos sua preferência e esperamos atendê-lo(a) em breve!
```

### Resposta Não Reconhecida

```
Não conseguimos entender sua resposta. Por favor, responda com uma das opções:

- CONFIRMAR: para confirmar seu agendamento
- REAGENDAR: para alterar a data/horário
- CANCELAR: para cancelar o agendamento

Se precisar de ajuda, entre em contato pelo telefone: [Telefone do Estabelecimento]
```

## Tabela de Registro de Interações no Supabase

Para rastrear as interações dos clientes via WhatsApp, utilizamos a tabela `whatsapp_interactions`:

```sql
CREATE TABLE whatsapp_interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID REFERENCES appointments(id),
  phone_number TEXT NOT NULL,
  message_content TEXT NOT NULL,
  interaction_type TEXT NOT NULL, -- 'confirm', 'reschedule', 'cancel', 'unknown'
  processed BOOLEAN DEFAULT false,
  action_taken TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para melhorar performance
CREATE INDEX idx_whatsapp_interactions_appointment_id ON whatsapp_interactions(appointment_id);
CREATE INDEX idx_whatsapp_interactions_phone_number ON whatsapp_interactions(phone_number);
CREATE INDEX idx_whatsapp_interactions_created_at ON whatsapp_interactions(created_at);
```

## Considerações de Segurança

1. **Validação de Mensagens**: Verificar se a mensagem realmente veio do número de telefone do cliente
2. **Limite de Tempo**: Considerar apenas respostas recentes (ex: últimas 48 horas)
3. **Confirmação de Ações Críticas**: Para cancelamentos, considerar enviar uma confirmação adicional
4. **Registro de Todas as Interações**: Manter um histórico completo para auditoria

## Monitoramento e Manutenção

1. **Dashboard de Interações**: Criar uma visualização para monitorar as interações recebidas
2. **Alertas para Respostas Não Processadas**: Configurar notificações para respostas que não puderam ser processadas automaticamente
3. **Análise de Padrões**: Revisar periodicamente as respostas não reconhecidas para melhorar o sistema

## Próximos Passos

1. Implementar o workflow no n8n conforme descrito
2. Criar a tabela de interações no Supabase
3. Configurar o webhook na Evolution API
4. Testar o fluxo completo com diferentes tipos de respostas
5. Monitorar e ajustar o sistema com base no feedback dos usuários
