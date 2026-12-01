# Guia de Implantação Manual da Função Edge Evolution Proxy

Este guia explica como implantar manualmente a função Edge `evolution-proxy` no Supabase usando a interface web do Supabase, sem depender do CLI.

## Pré-requisitos

- Acesso à conta do Supabase com permissões de administrador
- Arquivos da função `evolution-proxy` já criados localmente

## Passo 1: Acessar o Dashboard do Supabase

1. Acesse [https://app.supabase.com/](https://app.supabase.com/)
2. Faça login com suas credenciais
3. Selecione o projeto "Agenda Livre" (ID: oujlbmfqsgwsxddgualz)

## Passo 2: Navegar para Edge Functions

1. No menu lateral esquerdo, clique em "Edge Functions"
2. Você verá uma lista das funções existentes (como `send-whatsapp`)

## Passo 3: Criar Nova Função Edge

1. Clique no botão "Create a new function" (Criar uma nova função)
2. Preencha os seguintes campos:
   - **Name**: `evolution-proxy`
   - **Regions**: Selecione a região mais próxima do Brasil (como `sa-east-1`)
   - **HTTP Method**: Selecione "Any method" (Qualquer método)
   - **Verify JWT**: Desmarque esta opção (pois queremos permitir acesso anônimo)
3. Clique em "Create function" (Criar função)

## Passo 4: Copiar o Código da Função

1. Na tela do editor que aparece, substitua todo o código pelo conteúdo do arquivo `/www/wwwroot/agenda_livre/supabase/functions/evolution-proxy/index.ts`:

```typescript
// Supabase Edge Function - Evolution API Proxy
// Este proxy resolve o problema de CORS ao fazer requisições para a Evolution API

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const EVOLUTION_API_URL = Deno.env.get('EVOLUTION_API_URL') || 'https://evo.ab7digital.com.br'
const EVOLUTION_API_KEY = Deno.env.get('EVOLUTION_API_KEY') || '429683C4C977415CAAFCCE10F7D57E11'

console.log('Evolution API Proxy function initialized')

serve(async (req) => {
  try {
    // Verificar método
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey',
          'Access-Control-Max-Age': '86400',
        },
      })
    }

    // Extrair dados da requisição
    const url = new URL(req.url)
    const path = url.pathname.replace('/evolution-proxy', '')
    const targetUrl = `${EVOLUTION_API_URL}${path}`
    
    // Extrair corpo da requisição
    let body = null
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      body = await req.json()
    }

    console.log(`Proxying request to: ${targetUrl}`)

    // Fazer requisição para a Evolution API
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY
      },
      body: body ? JSON.stringify(body) : null
    })

    // Obter dados da resposta
    const responseData = await response.json()

    // Retornar resposta
    return new Response(JSON.stringify(responseData), {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (error) {
    console.error('Error in Evolution API proxy:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    })
  }
})
```

2. Clique em "Save" (Salvar)

## Passo 5: Criar Arquivo de Configuração

1. Clique no botão "+" para criar um novo arquivo
2. Nomeie o arquivo como `config.ts`
3. Cole o seguinte conteúdo:

```typescript
// Configurações para a função Edge Evolution API Proxy
export const config = {
  path: '/evolution-proxy/*',
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    headers: ['Content-Type', 'Authorization', 'apikey'],
  }
}
```

4. Clique em "Save" (Salvar)

## Passo 6: Configurar Variáveis de Ambiente

1. No menu lateral esquerdo, clique em "Settings" (Configurações)
2. Clique em "API" no submenu
3. Role para baixo até encontrar a seção "Environment Variables" (Variáveis de Ambiente)
4. Adicione as seguintes variáveis:
   - **EVOLUTION_API_URL**: `https://evo.ab7digital.com.br`
   - **EVOLUTION_API_KEY**: `429683C4C977415CAAFCCE10F7D57E11`
5. Clique em "Save" (Salvar)

## Passo 7: Implantar a Função

1. Volte para a seção "Edge Functions"
2. Selecione a função `evolution-proxy`
3. Clique no botão "Deploy" (Implantar)
4. Aguarde a conclusão da implantação (isso pode levar alguns minutos)

## Passo 8: Testar a Função

1. Após a implantação, copie a URL da função (algo como `https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy`)
2. Abra um terminal e execute o seguinte comando para testar a função:

```bash
curl -X GET "https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy/instance/list" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4NjM0NjQsImV4cCI6MjA2NDQzOTQ2NH0.FgdoOaxEHD8woyDhTndJKe3e3W2CyV6eeHWc6VS1Jsc" \
  -H "Content-Type: application/json"
```

3. Você deve receber uma resposta com a lista de instâncias do WhatsApp

## Passo 9: Atualizar o Frontend para Usar a Função

Após confirmar que a função está funcionando corretamente, atualize o frontend para usar a função `evolution-proxy` em vez de fazer chamadas diretas para a Evolution API:

```javascript
// Antes
const response = await fetch(`https://evo.ab7digital.com.br/instance/list`, {
  headers: {
    'apikey': EVOLUTION_API_KEY
  }
});

// Depois
const response = await fetch(`https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy/instance/list`, {
  headers: {
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
  }
});
```

## Conclusão

A função Edge `evolution-proxy` agora está implantada e pronta para uso. Ela resolverá os problemas de CORS ao fazer requisições para a Evolution API a partir do frontend.

## Solução de Problemas

Se encontrar algum problema durante a implantação ou uso da função:

1. Verifique os logs da função no dashboard do Supabase
2. Certifique-se de que as variáveis de ambiente estão configuradas corretamente
3. Verifique se a Evolution API está acessível
4. Certifique-se de que está usando o token de autenticação correto nas requisições
