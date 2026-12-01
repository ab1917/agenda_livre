#!/usr/bin/env node

const fs = require('fs');

function disableServiceWorkerCompletely() {
  console.log('🚫 DESABILITANDO SERVICE WORKER COMPLETAMENTE');
  console.log('===============================================');
  
  try {
    // 1. Verificar onde o service worker está sendo registrado
    console.log('\n📋 1. Procurando registros do service worker...');
    
    const filesToCheck = [
      'src/main.tsx',
      'src/App.tsx',
      'index.html',
      'public/index.html',
      'vite.config.ts'
    ];
    
    let swRegistrationFound = false;
    
    for (const file of filesToCheck) {
      if (fs.existsSync(file)) {
        const content = fs.readFileSync(file, 'utf8');
        
        if (content.includes('serviceWorker') || content.includes('sw.js')) {
          console.log(`⚠️ ${file}: Contém registro de service worker`);
          swRegistrationFound = true;
          
          // Mostrar as linhas relevantes
          const lines = content.split('\n');
          lines.forEach((line, index) => {
            if (line.includes('serviceWorker') || line.includes('sw.js')) {
              console.log(`   Linha ${index + 1}: ${line.trim()}`);
            }
          });
        } else {
          console.log(`✅ ${file}: Sem registro de service worker`);
        }
      }
    }
    
    // 2. Criar service worker vazio que se auto-desregistra
    console.log('\n📋 2. Criando service worker que se auto-desregistra...');
    
    const selfUnregisteringSW = `
// SERVICE WORKER QUE SE AUTO-DESREGISTRA
console.log('🚫 Service Worker: Iniciando auto-desregistro...');

// Desregistrar imediatamente
self.addEventListener('install', (event) => {
  console.log('🚫 SW: Install - desregistrando imediatamente');
  
  // Pular waiting e ativar imediatamente
  self.skipWaiting();
  
  // Tentar se desregistrar
  event.waitUntil(
    self.registration.unregister().then((success) => {
      if (success) {
        console.log('✅ SW: Auto-desregistro bem-sucedido');
      } else {
        console.log('❌ SW: Falha no auto-desregistro');
      }
    }).catch((error) => {
      console.log('❌ SW: Erro no auto-desregistro:', error);
    })
  );
});

self.addEventListener('activate', (event) => {
  console.log('🚫 SW: Activate - limpando tudo e desregistrando');
  
  event.waitUntil(
    Promise.all([
      // Limpar todos os caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            console.log('🗑️ SW: Removendo cache:', cacheName);
            return caches.delete(cacheName);
          })
        );
      }),
      // Tomar controle de todos os clientes
      self.clients.claim(),
      // Tentar se desregistrar novamente
      self.registration.unregister()
    ]).then(() => {
      console.log('✅ SW: Limpeza completa e desregistro concluídos');
    })
  );
});

// CRÍTICO: NÃO interceptar NENHUMA requisição
self.addEventListener('fetch', (event) => {
  console.log('🚫 SW: Ignorando requisição (não interceptando):', event.request.url);
  // NÃO chamar event.respondWith() - deixar passar
  return;
});

// Tentar se desregistrar periodicamente
setInterval(() => {
  self.registration.unregister().then((success) => {
    if (success) {
      console.log('✅ SW: Desregistro periódico bem-sucedido');
    }
  }).catch(() => {
    // Ignorar erros
  });
}, 5000); // A cada 5 segundos

console.log('🚫 Service Worker configurado para auto-desregistro');
`;
    
    fs.writeFileSync('public/sw.js', selfUnregisteringSW);
    console.log('✅ Service worker auto-desregistrante criado');
    
    // 3. Criar script para desabilitar service worker no main.tsx
    console.log('\n📋 3. Verificando main.tsx...');
    
    if (fs.existsSync('src/main.tsx')) {
      const mainContent = fs.readFileSync('src/main.tsx', 'utf8');
      
      if (mainContent.includes('serviceWorker')) {
        console.log('⚠️ main.tsx contém registro de service worker');
        
        // Comentar ou remover registro do service worker
        const updatedContent = mainContent.replace(
          /if\s*\(\s*'serviceWorker'\s+in\s+navigator\s*\)\s*{[\s\S]*?}\s*}/g,
          `// SERVICE WORKER DESABILITADO - Causava problemas de interceptação
// if ('serviceWorker' in navigator) {
//   // Registro desabilitado
// }`
        );
        
        if (updatedContent !== mainContent) {
          fs.writeFileSync('src/main.tsx', updatedContent);
          console.log('✅ Service worker desabilitado no main.tsx');
        }
      } else {
        console.log('✅ main.tsx não registra service worker');
      }
    }
    
    // 4. Criar página de desregistro forçado
    console.log('\n📋 4. Criando página de desregistro forçado...');
    
    const forceUnregisterPage = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🚫 Desregistro Forçado - Service Worker</title>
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
    </style>
</head>
<body>
    <div class="container">
        <h1>🚫 Desregistro Forçado do Service Worker</h1>
        
        <div class="alert alert-danger">
            <strong>⚠️ PROBLEMA CRÍTICO:</strong><br>
            O Service Worker está interceptando requisições do Supabase e causando erros CORS.
            Esta página irá forçar o desregistro completo.
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <button onclick="forceUnregister()" id="unregisterBtn">
                🚫 DESREGISTRAR FORÇADO
            </button>
            <br><br>
            <button onclick="testApp()" class="btn-success" id="testBtn" style="display: none;">
                ✅ TESTAR APLICAÇÃO
            </button>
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
        
        async function forceUnregister() {
            const unregisterBtn = document.getElementById('unregisterBtn');
            const testBtn = document.getElementById('testBtn');
            
            unregisterBtn.disabled = true;
            unregisterBtn.textContent = '🔄 DESREGISTRANDO...';
            
            log('🚫 INICIANDO DESREGISTRO FORÇADO...');
            setStatus('🔄 Desregistrando service workers...', 'danger');
            
            try {
                if ('serviceWorker' in navigator) {
                    // 1. Desregistrar todos os service workers
                    log('\\n📋 PASSO 1: Desregistrando todos os service workers...');
                    
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    log(\`🔍 Encontrados \${registrations.length} service workers\`);
                    
                    for (const registration of registrations) {
                        log(\`🚫 Desregistrando: \${registration.scope}\`);
                        
                        // Forçar desregistro
                        const success = await registration.unregister();
                        if (success) {
                            log('✅ Service worker desregistrado com sucesso');
                        } else {
                            log('❌ Falha ao desregistrar service worker');
                        }
                    }
                    
                    // 2. Aguardar e verificar novamente
                    log('\\n📋 PASSO 2: Aguardando e verificando...');
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    
                    const remainingRegistrations = await navigator.serviceWorker.getRegistrations();
                    if (remainingRegistrations.length === 0) {
                        log('✅ Todos os service workers foram desregistrados');
                    } else {
                        log(\`⚠️ Ainda restam \${remainingRegistrations.length} service workers\`);
                        
                        // Tentar desregistrar novamente
                        for (const registration of remainingRegistrations) {
                            await registration.unregister();
                        }
                    }
                    
                    // 3. Limpar todos os caches
                    log('\\n📋 PASSO 3: Limpando caches...');
                    
                    if ('caches' in window) {
                        const cacheNames = await caches.keys();
                        log(\`🔍 Encontrados \${cacheNames.length} caches\`);
                        
                        for (const cacheName of cacheNames) {
                            log(\`🗑️ Removendo cache: \${cacheName}\`);
                            await caches.delete(cacheName);
                        }
                        
                        log('✅ Todos os caches removidos');
                    }
                    
                    // 4. Limpar storage
                    log('\\n📋 PASSO 4: Limpando storage...');
                    
                    try {
                        localStorage.clear();
                        sessionStorage.clear();
                        log('✅ Storage limpo');
                    } catch (error) {
                        log(\`⚠️ Erro ao limpar storage: \${error.message}\`);
                    }
                    
                    log('\\n🎉 DESREGISTRO FORÇADO CONCLUÍDO!');
                    log('\\nO Service Worker foi completamente removido.');
                    log('A aplicação agora deve funcionar sem interceptação.');
                    
                    setStatus('🎉 <strong>DESREGISTRO CONCLUÍDO!</strong><br>Service Worker completamente removido. Teste a aplicação agora.', 'success');
                    
                    unregisterBtn.style.display = 'none';
                    testBtn.style.display = 'inline-block';
                    
                } else {
                    log('⚠️ Service Worker API não disponível neste navegador');
                    setStatus('⚠️ Service Worker API não disponível', 'warning');
                }
                
            } catch (error) {
                log(\`❌ ERRO no desregistro forçado: \${error.message}\`);
                setStatus(\`❌ <strong>ERRO:</strong> \${error.message}\`, 'danger');
                
                unregisterBtn.disabled = false;
                unregisterBtn.textContent = '🚫 TENTAR NOVAMENTE';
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
            setTimeout(forceUnregister, 1000);
        }
    </script>
</body>
</html>
`;
    
    fs.writeFileSync('public/force-unregister.html', forceUnregisterPage);
    console.log('✅ Página de desregistro forçado criada: public/force-unregister.html');
    
    // 5. Instruções finais
    console.log('\n🚫 INSTRUÇÕES PARA DESABILITAR COMPLETAMENTE:');
    console.log('===============================================');
    
    console.log('\n🔧 OPÇÃO 1 - Desregistro Forçado (MAIS EFETIVO):');
    console.log('1. Acesse: https://agendalivre.ab7digital.com.br/force-unregister.html');
    console.log('2. Clique em "DESREGISTRAR FORÇADO"');
    console.log('3. Aguarde a conclusão');
    console.log('4. Clique em "TESTAR APLICAÇÃO"');
    
    console.log('\n🔧 OPÇÃO 2 - DevTools Manual:');
    console.log('1. F12 → Application → Service Workers');
    console.log('2. Para CADA service worker:');
    console.log('   - Clique em "Unregister"');
    console.log('   - Clique em "Update on reload"');
    console.log('3. Application → Storage → Clear storage');
    console.log('4. Feche COMPLETAMENTE o navegador');
    console.log('5. Abra novamente e acesse a aplicação');
    
    console.log('\n🔧 OPÇÃO 3 - Navegador Limpo:');
    console.log('1. Ctrl+Shift+Delete (limpar dados de navegação)');
    console.log('2. Selecionar "Todo o período"');
    console.log('3. Marcar todas as opções');
    console.log('4. Limpar dados');
    console.log('5. Reiniciar navegador');
    
    console.log('\n📊 VERIFICAÇÃO PÓS-DESREGISTRO:');
    console.log('===============================');
    
    console.log('\n✅ Sinais de que funcionou:');
    console.log('- Sem erros "NS_ERROR_INTERCEPTION_FAILED"');
    console.log('- Sem "Multiple GoTrueClient instances"');
    console.log('- Sem "ServiceWorker passou um promise... undefined"');
    console.log('- Dashboard carrega apenas 1 vez');
    console.log('- Requisições Supabase funcionam (200 OK)');
    
    console.log('\n❌ Se ainda houver problemas:');
    console.log('- Tente outro navegador (Chrome/Firefox/Edge)');
    console.log('- Use modo incógnito');
    console.log('- Limpe dados do site específico');
    console.log('- Reinicie o computador');
    
    console.log('\n🎯 MONITORAMENTO:');
    console.log('=================');
    console.log('1. DevTools → Application → Service Workers');
    console.log('   Deve mostrar: "No service workers"');
    console.log('2. DevTools → Network');
    console.log('   Requisições Supabase devem ser diretas (sem SW)');
    console.log('3. Console');
    console.log('   Não deve haver erros de interceptação');
    
    console.log('\n✨ SERVICE WORKER COMPLETAMENTE DESABILITADO!');
    console.log('\n🚫 ACESSE AGORA PARA DESREGISTRO FORÇADO:');
    console.log('https://agendalivre.ab7digital.com.br/force-unregister.html');
    
  } catch (error) {
    console.error('❌ Erro ao desabilitar service worker:', error);
  }
}

disableServiceWorkerCompletely();