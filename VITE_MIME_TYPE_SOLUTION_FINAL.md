# Solução Final para Problemas de MIME Type no Vite

Este documento descreve a solução completa para resolver os problemas de MIME type encontrados na aplicação Vite.

## Problema

A aplicação estava apresentando erros de MIME type ao carregar arquivos JavaScript do Vite:

```
O carregamento de um módulo de "https://voceagenda.app/node_modules/.vite/deps/react_jsx-dev-runtime.js?v=13569e8d" foi bloqueado devido a um tipo MIME não permitido ("").
O carregamento de um módulo de "https://voceagenda.app/node_modules/.vite/deps/react-dom_client.js?v=8cc1d95b" foi bloqueado devido a um tipo MIME não permitido ("").
```

## Solução Implementada

### 1. Configuração do Nginx

O arquivo `nginx.conf` foi atualizado com as seguintes configurações:

- Regras específicas para módulos Vite com e sem parâmetros de query
- Configuração para arquivos de origem do projeto (src) com parâmetros de query
- Definição explícita de tipos MIME para JavaScript, TypeScript e CSS
- Configuração de proxy para o servidor Vite em modo de desenvolvimento/preview

```nginx
# Configuração específica para arquivos Vite
location ~ ^/node_modules/\.vite/ {
    add_header Content-Type "application/javascript";
    try_files $uri =404;
}

# Configuração específica para módulos Vite
location ~ ^/node_modules/\.vite/deps/ {
    add_header Content-Type "application/javascript";
    try_files $uri =404;
}

# Configuração para módulos específicos que estão causando problemas
location ~ ^/node_modules/\.vite/deps/react_jsx-dev-runtime\.js {
    add_header Content-Type "application/javascript" always;
    try_files $uri =404;
}

location ~ ^/node_modules/\.vite/deps/react-dom_client\.js {
    add_header Content-Type "application/javascript" always;
    try_files $uri =404;
}

# Configuração específica para módulos Vite com query parameters
location ~ ^/node_modules/\.vite/deps/.*\.js(\?v=[a-zA-Z0-9]+)?$ {
    proxy_pass http://localhost:7007;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    add_header Content-Type "application/javascript" always;
}

# Configuração para arquivos de origem do projeto com query parameters
location ~ ^/src/.*\.(js|ts|tsx)(\?t=[0-9]+)?$ {
    proxy_pass http://localhost:7007;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    add_header Content-Type "application/javascript" always;
}

# Configuração para arquivos CSS com query parameters
location ~ ^/src/.*\.css(\?t=[0-9]+)?$ {
    proxy_pass http://localhost:7007;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    add_header Content-Type "text/css" always;
}
```

### 2. Atualização do Script de Inicialização do Vite

O script `start-vite-server.sh` foi atualizado para forçar o uso de tipos MIME corretos:

```bash
# Iniciar o servidor Vite em modo de preview na porta 7007
# Adicionando configuração para garantir MIME types corretos
VITE_FORCE_SERVE_WITH_CORRECT_MIME_TYPES=true NODE_ENV=production npm run preview -- --port 7007 --host --strictPort &
```

### 3. Atualização da Configuração do Vite

O arquivo `vite.config.ts` foi atualizado com um plugin personalizado para garantir tipos MIME corretos:

```typescript
// Plugin para garantir MIME types corretos
{
  name: 'vite-plugin-correct-mime-types',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      // Forçar o tipo MIME correto para arquivos JavaScript
      if (req.url && (
          req.url.includes('node_modules/.vite/deps/') || 
          req.url.endsWith('.js') || 
          req.url.endsWith('.ts') || 
          req.url.endsWith('.tsx')
        )) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      }
      next();
    });
  }
}
```

## Como Usar

1. Para aplicar todas as alterações e reiniciar os serviços:
   ```
   ./restart-services.sh
   ```

2. Para diagnosticar problemas com o servidor Vite:
   ```
   ./diagnose-vite-server.sh
   ```

## Verificação

Após aplicar estas alterações, os erros de MIME type devem ser resolvidos. Verifique no console do navegador se não há mais erros relacionados a tipos MIME.

## Solução de Problemas Adicionais

Se ainda houver problemas com MIME types após aplicar estas alterações, considere:

1. Verificar se o servidor Nginx está usando a configuração atualizada:
   ```
   sudo nginx -t && sudo nginx -s reload
   ```

2. Verificar se o servidor Vite está em execução na porta correta:
   ```
   netstat -tuln | grep 7007
   ```

3. Limpar o cache do navegador ou usar o modo de navegação anônima para testar.

4. Verificar os logs do Nginx para identificar possíveis erros:
   ```
   sudo tail -f /var/log/nginx/error.log
   ```