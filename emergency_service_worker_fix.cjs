#!/usr/bin/env node

const fs = require('fs');

function emergencyServiceWorkerFix() {
  console.log('🚨 CORREÇÃO EMERGENCIAL DO SERVICE WORKER');
  console.log('==========================================');
  
  try {
    // 1. Desabilitar completamente o service worker atual
    console.log('\n📋 1. Desabilitando service worker atual...');
    
    const disabledServiceWorker = `
// SERVICE WORKER DESABILITADO TEMPORARIAMENTE
// Este arquivo foi desabilitado para corrigir problemas de interceptação

console.log('🚫 Service Worker desabilitado - não interceptará requisições');

// Não fazer nada - deixar todas as requisições passarem
self.addEventListener('install', (event) => {
  console.log('📦 SW: Install - fazendo skip');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('🔄 SW: Activate - limpando caches antigos');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          console.log('🗑️ Removendo cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
    }).then(() => {
      console.log('✅ Todos os caches removidos');
      return self.clients.claim();
    })
  );
});

// CRÍTICO: NÃO interceptar NENHUMA requisição
self.addEventListener('fetch', (event) => {
  // Deixar TODAS as requisições passarem sem interceptar
  console.log('🔄 SW: Deixando requisição passar:', event.request.url);
  return;
});

console.log('✅ Service Worker em modo seguro - não intercepta nada');
`;
    
    fs.writeFileSync('public/sw.js', disabledServiceWorker);
    console.log('✅ Service worker desabilitado criado');
    
    // 2. Criar página de emergência para limpeza total
    console.log('\n📋 2. Criando página de emergência...');
    
    const emergencyPage = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🚨 Correção Emergencial - Agenda Livre</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 800px;
            margin: 20px auto;
            padding: 20px;
            background: #f8f9fa;
            line-height: 1.6;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }
        h1 {
            color: #dc3545;
            text-align: center;
            margin-bottom: 30px;
        }
        .alert {
            padding: 20px;
            margin: 20px 0;
            border-radius: 8px;
            font-weight: bold;
        }
        .alert-danger {
            background: #f8d7da;
            color: #721c24;
            border: 2px solid #f5c6cb;
        }
        .alert-warning {
            background: #fff3cd;
            color: #856404;
            border: 2px solid #ffeaa7;
        }
        .alert-success {
            background: #d4edda;
            color: #155724;
            border: 2px solid #c3e6cb;
        }
        button {
            background: #dc3545;
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 18px;
            font-weight: bold;
            margin: 10px 5px;
            min-width: 200px;
        }
        button:hover {
            background: #c82333;
        }
        .btn-success {
            background: #28a745;
        }
        .btn-success:hover {
            background: #218838;
        }
        .btn-warning {
            background: #ffc107;
            color: #212529;
        }
        .btn-warning:hover {
            background: #e0a800;
        }
        #log {
            background: #f8f9fa;
            border: 2px solid #dee2e6;
            padding: 20px;
            border-radius: 8px;
            max-height: 400px;
            overflow-y: auto;
            font-family: 'Courier New', monospace;
            font-size: 14px;
            white-space: pre-wrap;
            margin-top: 20px;
        }
        .step {
            background: #e9ecef;
            padding: 15px;
            margin: 15px 0;
            border-radius: 8px;
            border-left: 4px solid #007bff;
        }
        .step h3 {
            margin-top: 0;
            color: #007bff;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚨 Correção Emergencial do Service Worker</h1>
        
        <div class="alert alert-danger">
            <strong>⚠️ PROBLEMA DETECTADO:</strong><br>
            O Service Worker está interceptando requisições do Supabase, causando erros CORS e múltiplos carregamentos.
        </div>
        
        <div class="alert alert-warning">
            <strong>🔧 SOLUÇÃO:</strong><br>
            Esta página irá desregistrar completamente todos os service workers e limpar todo o cache.
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <button onclick="emergencyFix()" id="fixBtn">
                🚨 CORREÇÃO EMERGENCIAL
            </button>
            <br><br>
            <button onclick="testApp()" class="btn-success" id="testBtn" style="display: none;">
                ✅ TESTAR APLICAÇÃO
            </button>
        </div>
        
        <div class="step">
            <h3>📋 O que esta correção fará:</h3>
            <ul>
                <li>🗑️ Desregistrar TODOS os service workers</li>
                <li>🧹 Limpar TODOS os caches</li>
                <li>🔄 Limpar localStorage e sessionStorage</li>
                <li>🚫 Desabilitar interceptação de requisições</li>
                <li>✅ Permitir que Supabase funcione normalmente</li>
            </ul>
        </div>
        
        <div class="step">
            <h3>🎯 Resultado esperado:</h3>
            <ul>
                <li>✅ Dashboard carrega apenas 1 vez</li>
                <li>✅ Sem erros CORS</li>
                <li>✅ Sem "Multiple GoTrueClient instances"</li>
                <li>✅ Requisições Supabase funcionando</li>
                <li>✅ Navegação fluida</li>
            </ul>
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
            statusDiv.className = \`alert alert-\${type}\`;
            statusDiv.innerHTML = message;
        }
        
        async function emergencyFix() {
            const fixBtn = document.getElementById('fixBtn');
            const testBtn = document.getElementById('testBtn');
            
            fixBtn.disabled = true;
            fixBtn.textContent = '🔄 EXECUTANDO...';
            
            log('🚨 INICIANDO CORREÇÃO EMERGENCIAL...');
            setStatus('🔄 Executando correção emergencial...', 'warning');
            
            try {
                // 1. Desregistrar TODOS os service workers
                log('\\n📋 PASSO 1: Desregistrando service workers...');
                
                if ('serviceWorker' in navigator) {
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    log(\`🔍 Encontrados \${registrations.length} service workers\`);
                    
                    for (const registration of registrations) {
                        log(\`🗑️ Desregistrando: \${registration.scope}\`);
                        const success = await registration.unregister();
                        if (success) {
                            log('✅ Service worker desregistrado com sucesso');
                        } else {
                            log('❌ Falha ao desregistrar service worker');
                        }
                    }
                    
                    // Aguardar um pouco para garantir que foi desregistrado
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    log('✅ Todos os service workers desregistrados');
                } else {
                    log('⚠️ Service Worker API não disponível');
                }
                
                // 2. Limpar TODOS os caches
                log('\\n📋 PASSO 2: Limpando caches...');
                
                if ('caches' in window) {
                    const cacheNames = await caches.keys();
                    log(\`🔍 Encontrados \${cacheNames.length} caches\`);
                    
                    for (const cacheName of cacheNames) {
                        log(\`🗑️ Removendo cache: \${cacheName}\`);
                        await caches.delete(cacheName);
                    }
                    
                    log('✅ Todos os caches removidos');
                } else {
                    log('⚠️ Cache API não disponível');
                }
                
                // 3. Limpar storage
                log('\\n📋 PASSO 3: Limpando storage...');
                
                try {
                    localStorage.clear();
                    log('✅ localStorage limpo');
                } catch (error) {
                    log(\`⚠️ Erro ao limpar localStorage: \${error.message}\`);
                }
                
                try {
                    sessionStorage.clear();
                    log('✅ sessionStorage limpo');
                } catch (error) {
                    log(\`⚠️ Erro ao limpar sessionStorage: \${error.message}\`);
                }
                
                // 4. Verificar se ainda há service workers
                log('\\n📋 PASSO 4: Verificação final...');
                
                if ('serviceWorker' in navigator) {
                    const remainingRegistrations = await navigator.serviceWorker.getRegistrations();
                    if (remainingRegistrations.length === 0) {
                        log('✅ Nenhum service worker restante');
                    } else {
                        log(\`⚠️ Ainda há \${remainingRegistrations.length} service workers\`);
                    }
                }
                
                log('\\n🎉 CORREÇÃO EMERGENCIAL CONCLUÍDA!');
                log('\\n📋 Próximos passos:');
                log('1. Clique em "TESTAR APLICAÇÃO"');
                log('2. Faça login normalmente');
                log('3. Verifique se o dashboard carrega apenas 1 vez');
                log('4. Monitore o console para confirmar que não há mais erros');
                
                setStatus('🎉 <strong>CORREÇÃO CONCLUÍDA!</strong><br>Clique em "TESTAR APLICAÇÃO" para verificar se os problemas foram resolvidos.', 'success');
                
                fixBtn.style.display = 'none';
                testBtn.style.display = 'inline-block';
                
            } catch (error) {
                log(\`❌ ERRO na correção emergencial: \${error.message}\`);
                setStatus(\`❌ <strong>ERRO:</strong> \${error.message}\`, 'danger');
                
                fixBtn.disabled = false;
                fixBtn.textContent = '🚨 TENTAR NOVAMENTE';
            }
        }
        
        function testApp() {
            log('🔄 Redirecionando para a aplicação...');
            window.location.href = '/';
        }
        
        // Auto-executar se parâmetro estiver presente
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('auto') === 'true') {
            log('🤖 Execução automática iniciada...');
            setTimeout(emergencyFix, 1000);
        }
    </script>
</body>
</html>
`;
    
    fs.writeFileSync('public/emergency-fix.html', emergencyPage);
    console.log('✅ Página de emergência criada: public/emergency-fix.html');
    
    // 3. Criar script para registrar o novo service worker desabilitado
    console.log('\n📋 3. Criando script de registro do SW desabilitado...');
    
    const registerScript = `
// Script para registrar o service worker desabilitado
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // Primeiro, desregistrar todos os service workers existentes
      const registrations = await navigator.serviceWorker.getRegistrations();
      console.log('🔍 Desregistrando', registrations.length, 'service workers existentes...');
      
      for (const registration of registrations) {
        await registration.unregister();
        console.log('🗑️ Service worker desregistrado:', registration.scope);
      }
      
      // Aguardar um pouco
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Registrar o novo service worker desabilitado
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('✅ Service worker desabilitado registrado:', registration.scope);
      
      // Forçar ativação imediata
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      
    } catch (error) {
      console.error('❌ Erro ao registrar service worker desabilitado:', error);
    }
  });
}
`;
    
    fs.writeFileSync('public/register-disabled-sw.js', registerScript);
    console.log('✅ Script de registro criado: public/register-disabled-sw.js');
    
    // 4. Instruções de uso
    console.log('\n🚨 INSTRUÇÕES EMERGENCIAIS:');
    console.log('============================');
    
    console.log('\n🔧 OPÇÃO 1 - Correção Automática (RECOMENDADA):');
    console.log('1. Acesse: https://agendalivre.ab7digital.com.br/emergency-fix.html');
    console.log('2. Clique em "CORREÇÃO EMERGENCIAL"');
    console.log('3. Aguarde a conclusão');
    console.log('4. Clique em "TESTAR APLICAÇÃO"');
    
    console.log('\n🔧 OPÇÃO 2 - Correção Manual:');
    console.log('1. F12 → Application → Service Workers');
    console.log('2. Clique em "Unregister" em TODOS os service workers');
    console.log('3. Application → Storage → Clear storage');
    console.log('4. Feche e abra o navegador');
    console.log('5. Acesse a aplicação normalmente');
    
    console.log('\n🔧 OPÇÃO 3 - Modo Incógnito:');
    console.log('1. Abra uma janela incógnita (Ctrl+Shift+N)');
    console.log('2. Acesse a aplicação');
    console.log('3. Teste se funciona normalmente');
    console.log('4. Se funcionar, limpe o cache da janela normal');
    
    console.log('\n📊 VERIFICAÇÕES PÓS-CORREÇÃO:');
    console.log('==============================');
    
    console.log('\n✅ O que DEVE acontecer:');
    console.log('- Dashboard carrega apenas 1 vez');
    console.log('- Sem erros "NS_ERROR_INTERCEPTION_FAILED"');
    console.log('- Sem "Multiple GoTrueClient instances"');
    console.log('- Requisições Supabase funcionam (200 OK)');
    console.log('- Login rápido e estável');
    
    console.log('\n❌ O que NÃO deve mais acontecer:');
    console.log('- Múltiplos carregamentos do dashboard');
    console.log('- Erros CORS');
    console.log('- "ServiceWorker passou um promise... undefined"');
    console.log('- Requisições duplicadas');
    
    console.log('\n🎯 MONITORAMENTO:');
    console.log('=================');
    console.log('1. Abra DevTools (F12)');
    console.log('2. Vá para Network tab');
    console.log('3. Recarregue a página');
    console.log('4. Verifique se há apenas 1 requisição de cada tipo');
    console.log('5. Confirme que não há erros vermelhos');
    
    console.log('\n✨ CORREÇÃO EMERGENCIAL CRIADA!');
    console.log('\n🚨 ACESSE AGORA:');
    console.log('https://agendalivre.ab7digital.com.br/emergency-fix.html');
    
  } catch (error) {
    console.error('❌ Erro na correção emergencial:', error);
  }
}

emergencyServiceWorkerFix();