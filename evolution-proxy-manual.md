# Instruções para Implantação Manual da Função Edge evolution-proxy

Como estamos enfrentando problemas com a autenticação do Supabase CLI, vamos implantar a função manualmente através da interface web do Supabase.

## 1. Preparar os arquivos

Os arquivos da função já estão prontos em:
- `/www/wwwroot/agenda_livre/supabase/functions/evolution-proxy/index.ts`
- `/www/wwwroot/agenda_livre/supabase/functions/evolution-proxy/config.ts`

## 2. Acessar o Dashboard do Supabase

1. Acesse [https://app.supabase.com/](https://app.supabase.com/)
2. Faça login com suas credenciais
3. Selecione o projeto "Agenda Livre" (ID: oujlbmfqsgwsxddgualz)

## 3. Navegar para Edge Functions

1. No menu lateral esquerdo, clique em "Edge Functions"
2. Você verá uma lista das funções existentes

## 4. Criar Nova Função Edge

1. Clique no botão "Create a new function" (Criar uma nova função)
2. Preencha os seguintes campos:
   - **Name**: `evolution-proxy`
   - **Regions**: Selecione a região mais próxima do Brasil (como `sa-east-1`)
   - **HTTP Method**: Selecione "Any method" (Qualquer método)
   - **Verify JWT**: Desmarque esta opção (pois queremos permitir acesso anônimo)
3. Clique em "Create function" (Criar função)

## 5. Adicionar o Código da Função

1. Na tela do editor que aparece, substitua todo o código pelo conteúdo do arquivo `/www/wwwroot/agenda_livre/supabase/functions/evolution-proxy/index.ts`
2. Clique em "Save" (Salvar)

## 6. Adicionar o Arquivo de Configuração

1. Clique no botão "+" para criar um novo arquivo
2. Nomeie o arquivo como `config.ts`
3. Cole o conteúdo do arquivo `/www/wwwroot/agenda_livre/supabase/functions/evolution-proxy/config.ts`
4. Clique em "Save" (Salvar)

## 7. Configurar Variáveis de Ambiente

1. No menu lateral esquerdo, clique em "Project Settings" (Configurações do Projeto)
2. Clique em "API" no submenu
3. Role para baixo até encontrar a seção "Environment Variables" (Variáveis de Ambiente)
4. Adicione as seguintes variáveis:
   - **EVOLUTION_API_URL**: `https://evo.ab7digital.com.br`
   - **EVOLUTION_API_KEY**: `429683C4C977415CAAFCCE10F7D57E11`
5. Clique em "Save" (Salvar)

## 8. Implantar a Função

1. Volte para a seção "Edge Functions"
2. Selecione a função `evolution-proxy`
3. Clique no botão "Deploy" (Implantar)
4. Aguarde a conclusão da implantação (isso pode levar alguns minutos)

## 9. Testar a Função

Após a implantação, você pode testar a função usando o seguinte comando:

```bash
curl -X GET "https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy/instance/list" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4NjM0NjQsImV4cCI6MjA2NDQzOTQ2NH0.FgdoOaxEHD8woyDhTndJKe3e3W2CyV6eeHWc6VS1Jsc" \
  -H "Content-Type: application/json"
```

## 10. Atualizar a URL no Frontend

Depois que a função estiver implantada, você precisará atualizar o frontend para usar a URL correta:

```javascript
// URL da função Edge evolution-proxy
const evolutionProxyUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy';
```

## Solução para o Erro 405 (Method Not Allowed)

O erro 405 que você está enfrentando ao tentar criar uma instância do WhatsApp pode ser causado por:

1. **Configuração incorreta do CORS**: A função Edge foi atualizada para lidar melhor com cabeçalhos CORS.
2. **Formato incorreto da requisição**: A função agora manipula melhor diferentes formatos de corpo de requisição.
3. **Problema no servidor da Evolution API**: A função agora adiciona logs detalhados para ajudar a diagnosticar problemas.

Após implantar a nova versão da função, o erro 405 deve ser resolvido. Se o problema persistir, os logs detalhados ajudarão a identificar a causa exata.
