#!/usr/bin/env node

const fs = require('fs');
const { execSync } = require('child_process');

console.log('🔧 Atualizando Service Worker para produção...\n');

const newServiceWorker = `// Service Worker para Agenda Livre PWA - PRODUÇÃO
const CACHE_NAME = 'agenda-livre-v2.0.0-${Date.now()}';
const STATIC_CACHE = 'agenda-livre-static-v2.0.0-${Date.now()}';
const DYNAMIC_CACHE = 'agenda-livre-dynamic-v2.0.0-${Date.now()}';

// FORÇA LIMPEZA COMPLETA DE CACHE ANTIGO
self.addEventListener('install', (event) => {
  console.log('[SW] PRODUÇÃO: Instalando Service Worker...');
  
  event.waitUntil(
    // LIMPAR TODOS OS CACHES ANTIGOS PRIMEIRO
    caches.keys()
      .then((cacheNames) => {
        console.log('[SW] PRODUÇÃO: Limpando TODOS os caches antigos...');
        return Promise.all(
          cacheNames.map((cacheName) => {
            console.log('[SW] PRODUÇÃO: Removendo cache:', cacheName);
            return caches.delete(cacheName);
          })
        );
      })
      .then(() => {
        console.log('[SW] PRODUÇÃO: Todos os caches antigos removidos');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW] PRODUÇÃO: Erro ao limpar caches:', error);
      })
  );
});

// Ativar Service Worker
self.addEventListener('activate', (event) => {
  console.log('[SW] PRODUÇÃO: Ativando Service Worker...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('[SW] PRODUÇÃO: Removendo cache antigo:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[SW] PRODUÇÃO: Service Worker ativado');
        return self.clients.claim();
      })
  );
});

// Interceptar requisições - PRODUÇÃO APENAS
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Ignorar requisições não-HTTP
  if (!request.url.startsWith('http')) {
    return;
  }
  
  // CRÍTICO: BLOQUEAR COMPLETAMENTE URLs DE DESENVOLVIMENTO
  const devPatterns = [
    'node_modules/.vite/',
    '/@vite/',
    '/@react-refresh',
    'localhost:4003',
    '.vite/deps/',
    '/src/',
    'main.tsx',
    'App.tsx',
    'react_jsx-dev-runtime.js',
    'react-dom_client.js',
    'normalize.css',
    'ios-fixes.css',
    'index.css'
  ];
  
  const isDev = devPatterns.some(pattern => request.url.includes(pattern)) ||
                url.pathname.startsWith('/@') ||
                url.pathname.includes('node_modules') ||
                url.searchParams.has('v') ||
                url.searchParams.has('t');
  
  if (isDev) {
    console.log('[SW] PRODUÇÃO: BLOQUEANDO URL de desenvolvimento:', request.url);
    // Retornar erro 404 para URLs de desenvolvimento
    event.respondWith(
      new Response('Not Found - Development URL blocked in production', {
        status: 404,
        statusText: 'Not Found'
      })
    );
    return;
  }
  
  // Para URLs de produção, usar estratégia network-first
  event.respondWith(
    fetch(request)
      .then(response => {
        // Se a resposta for bem-sucedida, retornar diretamente
        if (response.ok) {
          return response;
        }
        throw new Error('Network response was not ok');
      })
      .catch(() => {
        // Em caso de erro, tentar cache ou página offline
        return caches.match(request)
          .then(cachedResponse => {
            if (cachedResponse) {
              return cachedResponse;
            }
            // Se não houver cache, retornar página offline
            return caches.match('/offline.html');
          });
      })
  );
});

// Gerenciar mensagens do cliente
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    console.log('[SW] PRODUÇÃO: Limpando TODOS os caches...');
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          console.log('[SW] PRODUÇÃO: Removendo cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
    }).then(() => {
      console.log('[SW] PRODUÇÃO: Todos os caches limpos');
      event.ports[0].postMessage({ success: true });
    });
  }
});

console.log('[SW] PRODUÇÃO: Service Worker carregado - versão:', CACHE_NAME);`;

try {
  // 1. Atualizar service worker
  console.log('1️⃣ Atualizando service worker...');
  const swPath = '/www/wwwroot/agendalivre.ab7digital.com.br/sw.js';
  fs.writeFileSync(swPath, newServiceWorker);

  // 2. Criar script de limpeza de cache no HTML
  console.log('2️⃣ Adicionando script de limpeza no HTML...');
  const indexPath = '/www/wwwroot/agendalivre.ab7digital.com.br/index.html';
  let indexContent = fs.readFileSync(indexPath, 'utf8');
  
  const cacheCleanScript = `
  <script>
    // LIMPEZA FORÇADA DE CACHE - PRODUÇÃO
    console.log('🧹 PRODUÇÃO: Iniciando limpeza forçada de cache...');
    
    // 1. Limpar Service Worker caches
    if ('caches' in window) {
      caches.keys().then(names => {
        console.log('🧹 PRODUÇÃO: Caches encontrados:', names);
        return Promise.all(
          names.map(name => {
            console.log('🧹 PRODUÇÃO: Removendo cache:', name);
            return caches.delete(name);
          })
        );
      }).then(() => {
        console.log('✅ PRODUÇÃO: Todos os caches do Service Worker limpos');
      });
    }
    
    // 2. Sinalizar reset de autenticação para o app
    try {
      localStorage.setItem('force_auth_reset', 'true');
      console.log('✅ PRODUÇÃO: Flag de reset de autenticação definida');
    } catch (e) {
      console.log('⚠️ PRODUÇÃO: Erro ao definir flag de reset:', e);
    }
    
    // 3. Desregistrar service worker antigo
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.forEach(registration => {
          console.log('🧹 PRODUÇÃO: Desregistrando SW:', registration);
          registration.unregister();
        });
      });
    }
    
    console.log('✅ PRODUÇÃO: Limpeza de cache concluída');
  </script>`;
  
  // Inserir antes do script principal
  if (indexContent.includes('crossorigin src="/assets/index-')) {
    indexContent = indexContent.replace(
      /<script type="module" crossorigin src="\/assets\/index-/,
      cacheCleanScript + '\n    <script type="module" crossorigin src="/assets/index-'
    );
  } else {
    // Inserir antes do </body>
    indexContent = indexContent.replace('</body>', cacheCleanScript + '\n  </body>');
  }
  
  fs.writeFileSync(indexPath, indexContent);

  // 3. Criar página de diagnóstico
  console.log('3️⃣ Criando página de diagnóstico...');
  const diagnosticContent = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Diagnóstico de Cache - Produção</title>
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .success { color: green; }
        .error { color: red; }
        .info { color: blue; }
        pre { background: #f5f5f5; padding: 10px; border-radius: 5px; }
    </style>
</head>
<body>
    <h1>🔧 Diagnóstico de Cache - Produção</h1>
    <div id="status">Executando diagnóstico...</div>
    
    <h2>Resultados:</h2>
    <div id="results"></div>
    
    <h2>Ações:</h2>
    <button onclick="clearAllCaches()">🧹 Limpar Todos os Caches</button>
    <button onclick="testApp()">🧪 Testar App</button>
    <button onclick="location.reload()">🔄 Recarregar Página</button>
    
    <script>
        const results = document.getElementById('results');
        const status = document.getElementById('status');
        
        function log(message, type = 'info') {
            const div = document.createElement('div');
            div.className = type;
            div.innerHTML = new Date().toLocaleTimeString() + ': ' + message;
            results.appendChild(div);
            console.log(message);
        }
        
        async function runDiagnostic() {
            log('🔍 Iniciando diagnóstico...', 'info');
            
            // Verificar Service Worker
            if ('serviceWorker' in navigator) {
                const registrations = await navigator.serviceWorker.getRegistrations();
                log('📋 Service Workers registrados: ' + registrations.length, 'info');
                registrations.forEach((reg, i) => {
                    log('SW ' + (i+1) + ': ' + reg.scope, 'info');
                });
            }
            
            // Verificar caches
            if ('caches' in window) {
                const cacheNames = await caches.keys();
                log('📋 Caches encontrados: ' + cacheNames.length, 'info');
                cacheNames.forEach(name => {
                    log('Cache: ' + name, 'info');
                });
            }
            
            // Verificar storage
            log('📋 LocalStorage items: ' + localStorage.length, 'info');
            log('📋 SessionStorage items: ' + sessionStorage.length, 'info');
            
            // Testar URLs problemáticas
            const testUrls = [
                '/@vite/client',
                '/src/main.tsx',
                '/@react-refresh',
                '/assets/index-CtZgXVN9.js'
            ];
            
            for (const url of testUrls) {
                try {
                    const response = await fetch(url);
                    if (response.ok) {
                        log('✅ URL OK: ' + url, 'success');
                    } else {
                        log('❌ URL Error: ' + url + ' (' + response.status + ')', 'error');
                    }
                } catch (e) {
                    log('❌ URL Failed: ' + url + ' (' + e.message + ')', 'error');
                }
            }
            
            status.innerHTML = '✅ Diagnóstico concluído';
        }
        
        async function clearAllCaches() {
            log('🧹 Limpando todos os caches...', 'info');
            
            // Limpar Service Worker caches
            if ('caches' in window) {
                const names = await caches.keys();
                await Promise.all(names.map(name => caches.delete(name)));
                log('✅ Caches do Service Worker limpos', 'success');
            }
            
            // Limpar storage
            localStorage.clear();
            sessionStorage.clear();
            log('✅ Storage local limpo', 'success');
            
            // Desregistrar service workers
            if ('serviceWorker' in navigator) {
                const registrations = await navigator.serviceWorker.getRegistrations();
                await Promise.all(registrations.map(reg => reg.unregister()));
                log('✅ Service Workers desregistrados', 'success');
            }
            
            log('🎉 Limpeza completa finalizada!', 'success');
        }
        
        function testApp() {
            log('🧪 Redirecionando para o app...', 'info');
            setTimeout(() => {
                window.location.href = '/app';
            }, 1000);
        }
        
        // Executar diagnóstico automaticamente
        runDiagnostic();
    </script>
</body>
</html>`;
  
  fs.writeFileSync('/www/wwwroot/agendalivre.ab7digital.com.br/diagnostic.html', diagnosticContent);

  console.log('\n✅ SERVICE WORKER ATUALIZADO PARA PRODUÇÃO!');
  console.log('═'.repeat(60));
  console.log('🔧 Diagnóstico: https://agendalivre.ab7digital.com.br/diagnostic.html');
  console.log('🧪 Teste: https://agendalivre.ab7digital.com.br/cache-test.html');
  console.log('🌐 App: https://agendalivre.ab7digital.com.br/app');
  console.log('');
  console.log('💡 O Service Worker agora:');
  console.log('   ✅ Bloqueia URLs de desenvolvimento');
  console.log('   ✅ Força limpeza de cache antigo');
  console.log('   ✅ Usa estratégia network-first');
  console.log('   ✅ Inclui script de limpeza no HTML');

} catch (error) {
  console.error('❌ Erro:', error.message);
  process.exit(1);
}
