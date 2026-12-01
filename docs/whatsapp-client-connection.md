# Guia de Conexão do WhatsApp do Cliente ao Sistema de Envios

Este guia explica como conectar o WhatsApp do cliente ao sistema de envios automáticos usando Evolution API, n8n e Supabase.

## Visão Geral do Processo

Para enviar mensagens WhatsApp para os clientes, precisamos de duas abordagens diferentes:

1. **Conexão do WhatsApp do Profissional/Negócio**: Uma única instância WhatsApp conectada à Evolution API que envia todas as mensagens
2. **Envio para os Clientes**: Utilizar os números de telefone dos clientes armazenados no Supabase para enviar mensagens

Este guia foca na primeira parte: como configurar a instância WhatsApp do profissional/negócio na Evolution API.

## Pré-requisitos

- Evolution API instalada e configurada em `evo.ab7digital.com.br`
- n8n instalado e configurado em `n8n.ab7digital.com.br`
- Acesso ao Supabase com dados dos clientes
- Um smartphone com WhatsApp instalado para o número do negócio

## Etapas para Conexão do WhatsApp

### 1. Criar uma Instância na Evolution API

Primeiro, precisamos criar uma instância na Evolution API que representará o WhatsApp do negócio:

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

### 2. Criar Workflow no n8n para Gerenciar a Conexão

#### Workflow de Gerenciamento de Conexão

1. Acesse o n8n em `https://n8n.ab7digital.com.br/`
2. Crie um novo workflow chamado "WhatsApp - Gerenciamento de Conexão"
3. Adicione um nó "Webhook" como trigger:
   - **Authentication**: None (ou Basic/Header se preferir)
   - **HTTP Method**: POST
   - **Path**: `/evolution-api/connection-status`
   - **Response Mode**: Last Node

4. Adicione um nó "Switch" após o webhook para lidar com diferentes eventos:
   - **Data Type**: String
   - **Value**: `{{ $json.event }}`
   - **Rules**:
     - **Rule 1**: Equal to: `qr` (para lidar com QR codes)
     - **Rule 2**: Equal to: `connection.update` (para lidar com atualizações de conexão)
     - **Rule 3**: Equal to: `connection.open` (para quando a conexão for estabelecida)

5. Para o caso `qr`, adicione:
   - Um nó "HTTP Request" para salvar o QR code em um serviço de armazenamento
   - Um nó "Supabase" para registrar o status no banco de dados
   - Um nó "Send Email" para notificar o administrador sobre o novo QR code

6. Para o caso `connection.update`, adicione:
   - Um nó "Supabase" para atualizar o status da conexão
   - Lógica condicional para lidar com diferentes estados de conexão

7. Para o caso `connection.open`, adicione:
   - Um nó "Supabase" para registrar que a conexão foi estabelecida com sucesso
   - Um nó "Send Email" para notificar o administrador

8. Ative o workflow

### 3. Criar Interface para Exibir o QR Code

Crie uma página simples que exibe o QR code para o administrador ou profissional escanear:

```typescript
// src/pages/WhatsAppConnection.tsx
import React, { useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';

const WhatsAppConnection = () => {
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<string>('disconnected');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConnectionStatus = async () => {
      setLoading(true);
      
      // Buscar status da conexão no Supabase
      const { data, error } = await supabase
        .from('whatsapp_connection')
        .select('*')
        .eq('instance_name', 'agenda_livre')
        .single();
      
      if (error) {
        console.error('Erro ao buscar status da conexão:', error);
      } else if (data) {
        setConnectionStatus(data.status);
        setQrCode(data.qr_code);
      }
      
      setLoading(false);
    };
    
    fetchConnectionStatus();
    
    // Configurar polling para atualizar o status a cada 10 segundos
    const interval = setInterval(fetchConnectionStatus, 10000);
    
    return () => clearInterval(interval);
  }, []);
  
  const regenerateQrCode = async () => {
    try {
      const response = await fetch('/api/regenerate-whatsapp-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ instance: 'agenda_livre' }),
      });
      
      if (response.ok) {
        alert('QR Code regenerado com sucesso! Aguarde alguns segundos para atualização.');
      } else {
        alert('Erro ao regenerar QR Code. Tente novamente.');
      }
    } catch (error) {
      console.error('Erro ao regenerar QR Code:', error);
      alert('Erro ao regenerar QR Code. Tente novamente.');
    }
  };
  
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Conexão do WhatsApp</h1>
      
      {loading ? (
        <p>Carregando status da conexão...</p>
      ) : (
        <div className="mb-4">
          <p className="mb-2">
            <strong>Status da Conexão:</strong>{' '}
            <span className={`px-2 py-1 rounded ${
              connectionStatus === 'connected' ? 'bg-green-200 text-green-800' : 
              connectionStatus === 'disconnected' ? 'bg-red-200 text-red-800' : 
              'bg-yellow-200 text-yellow-800'
            }`}>
              {connectionStatus === 'connected' ? 'Conectado' : 
               connectionStatus === 'disconnected' ? 'Desconectado' : 
               'Aguardando QR Code'}
            </span>
          </p>
        </div>
      )}
      
      {connectionStatus !== 'connected' && qrCode && (
        <div className="mb-4">
          <h2 className="text-xl font-semibold mb-2">Escaneie o QR Code com o WhatsApp</h2>
          <div className="border p-4 inline-block bg-white">
            <img src={qrCode} alt="WhatsApp QR Code" width="300" height="300" />
          </div>
          <p className="mt-2 text-sm text-gray-600">
            Abra o WhatsApp no seu celular, vá em Configurações &gt; Dispositivos Conectados &gt; Conectar um Dispositivo
          </p>
        </div>
      )}
      
      {connectionStatus !== 'connected' && (
        <button
          onClick={regenerateQrCode}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Regenerar QR Code
        </button>
      )}
      
      {connectionStatus === 'connected' && (
        <div className="p-4 bg-green-100 border border-green-400 rounded">
          <p className="text-green-800">
            <strong>WhatsApp conectado com sucesso!</strong> O sistema está pronto para enviar mensagens.
          </p>
        </div>
      )}
    </div>
  );
};

export default WhatsAppConnection;
```

### 4. Criar Tabela no Supabase para Gerenciar a Conexão

Execute o seguinte SQL no Supabase para criar a tabela de gerenciamento de conexão:

```sql
-- Tabela para gerenciar a conexão do WhatsApp
CREATE TABLE whatsapp_connection (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  instance_name TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'disconnected', -- 'disconnected', 'qr_ready', 'connected'
  qr_code TEXT,
  phone_number TEXT,
  phone_connected BOOLEAN DEFAULT FALSE,
  last_connected_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Inserir a instância padrão
INSERT INTO whatsapp_connection (instance_name, status)
VALUES ('agenda_livre', 'disconnected')
ON CONFLICT (instance_name) DO NOTHING;

-- Políticas de segurança
ALTER TABLE whatsapp_connection ENABLE ROW LEVEL SECURITY;

-- Apenas administradores podem ver e gerenciar conexões
CREATE POLICY admin_whatsapp_connection ON whatsapp_connection
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (SELECT user_id FROM admin_users));
```

### 5. Criar Função Edge no Supabase para Regenerar QR Code

```typescript
// supabase/functions/regenerate-whatsapp-qr/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { instance } = await req.json()
    
    if (!instance) {
      throw new Error('Instance name is required')
    }

    // Inicializar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // URL da Evolution API
    const evolutionApiUrl = Deno.env.get('EVOLUTION_API_URL') || 'https://evo.ab7digital.com.br'
    const evolutionApiKey = Deno.env.get('EVOLUTION_API_KEY') || ''
    
    // Chamar a Evolution API para regenerar o QR code
    const response = await fetch(`${evolutionApiUrl}/instance/qrcode/generate/${instance}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionApiKey
      }
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Erro ao regenerar QR code: ${errorText}`)
    }
    
    // Atualizar o status no Supabase
    await supabase
      .from('whatsapp_connection')
      .update({
        status: 'qr_ready',
        updated_at: new Date().toISOString()
      })
      .eq('instance_name', instance)
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'QR code regenerado com sucesso'
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  } catch (error) {
    console.error('Erro ao processar requisição:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})
```

### 6. Adicionar Rota para a Página de Conexão

Adicione a rota para a página de conexão no seu arquivo de rotas:

```typescript
// src/App.tsx ou arquivo de rotas equivalente
import WhatsAppConnection from './pages/WhatsAppConnection';

// ...

<Route path="/admin/whatsapp-connection" element={<WhatsAppConnection />} />

// ...
```

### 7. Configurar Webhook na Evolution API

Configure o webhook na Evolution API para notificar o n8n sobre eventos de conexão:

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

## Processo de Conexão para o Administrador

1. O administrador acessa a página `/admin/whatsapp-connection`
2. Se não houver uma conexão ativa, um QR code será exibido
3. O administrador abre o WhatsApp no smartphone e escaneia o QR code:
   - Abra o WhatsApp
   - Vá em Configurações > Dispositivos Conectados > Conectar um Dispositivo
   - Escaneie o QR code exibido na tela
4. Após escanear, a Evolution API detecta a conexão e notifica o n8n via webhook
5. O n8n atualiza o status da conexão no Supabase
6. A página de conexão atualiza automaticamente para mostrar "Conectado"

## Verificação da Conexão

Para verificar se a conexão está funcionando corretamente:

```bash
# Verificar status da conexão
curl -X GET \
  "https://evo.ab7digital.com.br/instance/connectionState?key=agenda_livre" \
  -H "apikey: SUA_CHAVE_API_EVOLUTION"

# Enviar mensagem de teste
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

## Manutenção da Conexão

A conexão do WhatsApp pode ocasionalmente ser desconectada. Para lidar com isso:

1. Configure o n8n para monitorar o status da conexão periodicamente
2. Se a conexão for perdida, envie uma notificação para o administrador
3. O administrador pode acessar a página de conexão e escanear um novo QR code

## Próximos Passos

Após conectar o WhatsApp do negócio, você pode:

1. Configurar os fluxos de envio de mensagens de confirmação
2. Configurar os fluxos de envio de lembretes
3. Implementar o processamento de respostas dos clientes

Lembre-se que esta configuração conecta apenas o WhatsApp do negócio à Evolution API. Os clientes não precisam conectar seus WhatsApps - eles apenas receberão mensagens normalmente em seus aplicativos WhatsApp.
