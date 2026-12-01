# Solução para Problemas de MIME Type no Vite

Este documento descreve as alterações feitas para resolver os problemas de MIME type encontrados na aplicação Vite.

## Problema

A aplicação estava apresentando erros de MIME type ao carregar arquivos JavaScript do Vite:

```
O carregamento de um módulo de "https://voceagenda.app/node_modules/.vite/deps/react_jsx-dev-runtime.js?v=13569e8d" foi bloqueado devido a um tipo MIME não permitido ("").
```

## Solução Implementada

### 1. Atualização do Script de Build

O script `build-app.sh` foi atualizado para:
- Limpar a pasta `dist` antes do build
- Verificar se o build foi bem-sucedido
- Definir permissões corretas para os arquivos gerados

### 2. Configuração do Nginx

O arquivo `nginx.conf` foi atualizado para:
- Adicionar configurações específicas para arquivos Vite
- Definir os tipos MIME corretos para arquivos JavaScript, TypeScript e CSS
- Configurar proxy para o servidor Vite em modo de desenvolvimento/preview
- Atualizar a política CSP para permitir WebSockets

### 3. Script de Inicialização do Servidor Vite

O script `start-vite-server.sh` foi atualizado para:
- Verificar se a pasta `dist` existe antes de iniciar o servidor
- Executar o build se necessário
- Salvar o PID do processo para referência futura

### 4. Scripts de Diagnóstico e Reinicialização

Foram criados dois novos scripts:
- `restart-services.sh`: Para reiniciar todos os serviços após as alterações
- `diagnose-vite-server.sh`: Para diagnosticar problemas com o servidor Vite

## Como Usar

1. Para reiniciar todos os serviços após as alterações:
   ```
   ./restart-services.sh
   ```

2. Para diagnosticar problemas com o servidor Vite:
   ```
   ./diagnose-vite-server.sh
   ```

## Observações Importantes

- A configuração do Nginx agora define explicitamente os tipos MIME para arquivos JavaScript e CSS
- O servidor Vite em modo de preview é executado na porta 7007
- A política CSP foi atualizada para permitir WebSockets necessários para o HMR (Hot Module Replacement)

## Verificação

Após aplicar estas alterações, os erros de MIME type devem ser resolvidos. Verifique no console do navegador se não há mais erros relacionados a tipos MIME.