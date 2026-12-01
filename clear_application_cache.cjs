#!/usr/bin/env node

const fs = require('fs');

function clearApplicationCache() {
  console.log('🧹 Limpando cache da aplicação...');
  
  try {
    // 1. Criar script para desregistrar service worker
    console.log('\n📋 1. Criando script para desregistrar service worker...');
    
    const unregisterScript = `
// Script para desregistrar service worker problemático
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(function(registrations) {
    console.log('🔍 Service Workers encontrados:', registrations.length);
    
    for(let registration of registrations) {
      console.log('🗑️ Desregistrando service worker:', registration.scope);
      registration.unregister().then(function(success) {
        if (success) {
          console.log('✅ Service worker desregistrado com sucesso');
        } else {
          console.log('❌ Falha ao desregistrar service worker');
        }
      });
    }
  });
  
  // Limpar todos os caches
  if ('caches' in window) {
    caches.keys().then(function(cacheNames) {
      console.log('🔍 Caches encontrados:', cacheNames.length);
      
      return Promise.all(
        cacheNames.map(function(cacheName) {
          console.log('🗑️ Removendo cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
    }).then(function() {
      console.log('✅ Todos os caches removidos');
      alert('Cache limpo! Recarregue a página (Ctrl+Shift+R)');
    });
  }
}
`;
    
    fs.writeFileSync('public/clear-cache.js', unregisterScript);
    console.log('✅ Script de limpeza criado: public/clear-cache.js');
    
    // 2. Criar página HTML para limpeza
    console.log('\n📋 2. Criando página de limpeza...');
    
    const clearCacheHtml = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Limpeza de Cache - Agenda Livre</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 600px;
            margin: 50px auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            text-align: center;
        }
        .status {
            padding: 15px;
            margin: 15px 0;
            border-radius: 5px;
            font-weight: bold;
        }
        .success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .warning { background: #fff3cd; color: #856404; border: 1px solid #ffeaa7; }
        .error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        button {
            background: #007bff;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 5px;
            cursor: pointer;
            font-size: 16px;
            margin: 10px 5px;
        }
        button:hover {
            background: #0056b3;
        }
        .danger {
            background: #dc3545;
        }
        .danger:hover {
            background: #c82333;
        }
        #log {
            background: #f8f9fa;
            border: 1px solid #dee2e6;
            padding: 15px;
            border-radius: 5px;
            max-height: 300px;
            overflow-y: auto;
            font-family: monospace;
            font-size: 14px;
            white-space: pre-wrap;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🧹 Limpeza de Cache - Agenda Livre</h1>
        
        <div class="warning status">
            ⚠️ Esta página irá limpar completamente o cache da aplicação e desregistrar service workers problemáticos.
        </div>
        
        <div>
            <button onclick="clearEverything()">🗑️ Limpar Tudo</button>
            <button onclick="clearCacheOnly()">📦 Limpar Apenas Cache</button>
            <button onclick="unregisterSWOnly()" class="danger">⚙️ Desregistrar Service Workers</button>
            <button onclick="reloadApp()">🔄 Recarregar App</button>
        </div>
        
        <div id="status"></div>
        <div id="log"></div>
    </div>

    <script>
        function log(message) {
            const logDiv = document.getElementById('log');
            const timestamp = new Date().toLocaleTimeString();
            logDiv.textContent += \`[\${timestamp}] \${message}\\n\`;
            logDiv.scrollTop = logDiv.scrollHeight;
            console.log(message);
        }
        
        function setStatus(message, type = 'success') {
            const statusDiv = document.getElementById('status');
            statusDiv.className = \`status \${type}\`;
            statusDiv.textContent = message;
        }
        
        async function clearCacheOnly() {
            log('🧹 Iniciando limpeza de cache...');
            
            if ('caches' in window) {
                try {
                    const cacheNames = await caches.keys();
                    log(\`🔍 Encontrados \${cacheNames.length} caches\`);
                    
                    for (const cacheName of cacheNames) {
                        log(\`🗑️ Removendo cache: \${cacheName}\`);
                        await caches.delete(cacheName);
                    }
                    
                    log('✅ Todos os caches removidos');
                    setStatus('✅ Cache limpo com sucesso!', 'success');
                } catch (error) {
                    log(\`❌ Erro ao limpar cache: \${error.message}\`);
                    setStatus('❌ Erro ao limpar cache', 'error');
                }
            } else {
                log('⚠️ Cache API não disponível');
                setStatus('⚠️ Cache API não disponível', 'warning');
            }
        }
        
        async function unregisterSWOnly() {
            log('⚙️ Desregistrando service workers...');
            
            if ('serviceWorker' in navigator) {
                try {
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    log(\`🔍 Encontrados \${registrations.length} service workers\`);
                    
                    for (const registration of registrations) {
                        log(\`🗑️ Desregistrando: \${registration.scope}\`);
                        const success = await registration.unregister();
                        if (success) {
                            log('✅ Service worker desregistrado');
                        } else {
                            log('❌ Falha ao desregistrar');
                        }
                    }
                    
                    setStatus('✅ Service workers desregistrados!', 'success');
                } catch (error) {
                    log(\`❌ Erro ao desregistrar service workers: \${error.message}\`);
                    setStatus('❌ Erro ao desregistrar service workers', 'error');
                }
            } else {
                log('⚠️ Service Worker API não disponível');
                setStatus('⚠️ Service Worker API não disponível', 'warning');
            }
        }
        
        async function clearEverything() {
            log('🚀 Iniciando limpeza completa...');
            setStatus('🔄 Limpando tudo...', 'warning');
            
            await clearCacheOnly();
            await unregisterSWOnly();
            
            // Limpar localStorage
            try {
                localStorage.clear();
                log('✅ localStorage limpo');
            } catch (error) {
                log(\`⚠️ Erro ao limpar localStorage: \${error.message}\`);
            }
            
            // Limpar sessionStorage
            try {
                sessionStorage.clear();
                log('✅ sessionStorage limpo');
            } catch (error) {
                log(\`⚠️ Erro ao limpar sessionStorage: \${error.message}\`);
            }
            
            log('🎉 Limpeza completa finalizada!');
            setStatus('🎉 Limpeza completa! Recarregue a página.', 'success');
        }
        
        function reloadApp() {
            log('🔄 Recarregando aplicação...');
            window.location.href = '/';
        }
        
        // Auto-executar limpeza se parâmetro estiver presente
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('auto') === 'true') {
            log('🤖 Execução automática iniciada...');
            clearEverything();
        }
    </script>
</body>
</html>
`;
    
    fs.writeFileSync('public/clear-cache.html', clearCacheHtml);
    console.log('✅ Página de limpeza criada: public/clear-cache.html');
    
    // 3. Criar versão simplificada do service worker
    console.log('\n📋 3. Criando service worker simplificado...');
    
    const simpleServiceWorker = `
// Service Worker SIMPLIFICADO para Agenda Livre
const CACHE_NAME = 'agenda-livre-simple-v1.0.0';

// Apenas recursos estáticos básicos
const STATIC_FILES = [
  '/',
  '/manifest.json',
  '/favicon.ico'
];

// Instalar
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando service worker simplificado...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

// Ativar
self.addEventListener('activate', (event) => {
  console.log('[SW] Ativando service worker simplificado...');
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch - MUITO SIMPLES
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // NÃO interceptar NADA que possa causar problemas
  if (
    // Supabase (CRÍTICO)
    url.hostname.includes('supabase.co') ||
    // APIs
    url.pathname.includes('/api/') ||
    url.pathname.includes('/rpc/') ||
    url.pathname.includes('/rest/') ||
    // Desenvolvimento
    url.hostname.includes('localhost') ||
    url.pathname.includes('/@') ||
    url.pathname.includes('node_modules') ||
    // Outros
    url.hostname.includes('stripe.com') ||
    url.hostname.includes('evolution-api')
  ) {
    // Deixar passar sem interceptar
    return;
  }
  
  // Apenas para recursos estáticos muito básicos
  if (event.request.destination === 'image') {
    event.respondWith(
      caches.match(event.request)
        .then(response => response || fetch(event.request))
    );
  }
});
`;
    
    fs.writeFileSync('public/sw-simple.js', simpleServiceWorker);
    console.log('✅ Service worker simplificado criado: public/sw-simple.js');
    
    // 4. Instruções para o usuário
    console.log('\n📋 INSTRUÇÕES PARA CORRIGIR OS PROBLEMAS:');
    console.log('=====================================');
    
    console.log('\n🔧 OPÇÃO 1 - Limpeza Automática:');
    console.log('1. Acesse: https://agendalivre.ab7digital.com.br/clear-cache.html');
    console.log('2. Clique em "Limpar Tudo"');
    console.log('3. Recarregue a página com Ctrl+Shift+R');
    
    console.log('\n🔧 OPÇÃO 2 - Limpeza Manual:');
    console.log('1. Abra DevTools (F12)');
    console.log('2. Vá para Application > Storage');
    console.log('3. Clique em "Clear storage"');
    console.log('4. Vá para Application > Service Workers');
    console.log('5. Clique em "Unregister" em todos os service workers');
    console.log('6. Recarregue com Ctrl+Shift+R');
    
    console.log('\n🔧 OPÇÃO 3 - Substituir Service Worker:');
    console.log('1. Substitua public/sw.js por public/sw-simple.js');
    console.log('2. Ou desabilite completamente o service worker');
    
    console.log('\n💡 PROBLEMAS IDENTIFICADOS E SOLUÇÕES:');
    console.log('=====================================');
    
    console.log('\n1. ❌ Service Worker interceptando Supabase');
    console.log('   ✅ Solução: SW simplificado que ignora Supabase');
    
    console.log('\n2. ❌ Múltiplas instâncias GoTrueClient');
    console.log('   ✅ Solução: Usar singleton client');
    
    console.log('\n3. ❌ Função get_user_plan_limits falhando');
    console.log('   ✅ Solução: Migrar para get_unified_dashboard_metrics');
    
    console.log('\n4. ❌ Múltiplas requisições duplicadas');
    console.log('   ✅ Solução: Cache otimizado no hook unificado');
    
    console.log('\n5. ❌ Re-renders desnecessários');
    console.log('   ✅ Solução: React.memo e useCallback implementados');
    
    console.log('\n📋 TESTE APÓS CORREÇÃO:');
    console.log('1. Limpe o cache completamente');
    console.log('2. Acesse a aplicação');
    console.log('3. Monitore Network tab no DevTools');
    console.log('4. Verifique se não há mais erros CORS');
    console.log('5. Confirme que dashboard carrega apenas 1 vez');
    
    console.log('\n✨ Scripts de correção criados com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro ao criar scripts de correção:', error);
  }
}

clearApplicationCache();