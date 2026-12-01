// Servidor proxy para Evolution API
const http = require('http');
const https = require('https');
const url = require('url');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Configurações da API
const EVOLUTION_API_URL = process.env.VITE_EVOLUTION_API_URL || 'https://evo.ab7digital.com.br';
const EVOLUTION_API_KEY = process.env.VITE_EVOLUTION_API_KEY;
const PORT = 3000;

console.log('🚀 Iniciando servidor proxy da Evolution API...');
console.log('📡 URL da Evolution API:', EVOLUTION_API_URL);
console.log('🔑 Chave da API:', EVOLUTION_API_KEY ? `${EVOLUTION_API_KEY.substring(0, 5)}...${EVOLUTION_API_KEY.substring(EVOLUTION_API_KEY.length - 5)}` : 'NÃO CONFIGURADA');

// Função para encaminhar requisições para a Evolution API
async function forwardToApi(req, res, apiPath, method, body) {
  try {
    const contentLength = Buffer.byteLength(body || '');
    
    const options = {
      hostname: url.parse(EVOLUTION_API_URL).hostname,
      port: 443,
      path: apiPath,
      method: method || req.method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': contentLength,
        'apikey': EVOLUTION_API_KEY,
        'User-Agent': 'Evolution-API-Proxy',
        'Accept': 'application/json'
      }
    };
    
    console.log(`📤 ${options.method} ${EVOLUTION_API_URL}${apiPath}`);
    if (body && ['POST', 'PUT', 'PATCH'].includes(options.method)) {
      console.log('📦 Body:', body);
    }
    
    return new Promise((resolve, reject) => {
      const proxyReq = https.request(options, (proxyRes) => {
        console.log(`📥 Status: ${proxyRes.statusCode}`);
        
        // Configurar headers CORS
        const responseHeaders = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey, Accept, Content-Length',
          'Access-Control-Allow-Credentials': 'true'
        };
        
        // Adicionar headers da resposta da API
        Object.keys(proxyRes.headers).forEach(key => {
          if (!key.toLowerCase().startsWith('access-control-')) {
            responseHeaders[key] = proxyRes.headers[key];
          }
        });
        
        let responseBody = '';
        proxyRes.on('data', (chunk) => {
          responseBody += chunk.toString();
        });
        
        proxyRes.on('end', () => {
          console.log('📥 Response:', responseBody.substring(0, 200) + (responseBody.length > 200 ? '...' : ''));
          
          res.writeHead(proxyRes.statusCode, responseHeaders);
          res.end(responseBody);
          resolve();
        });
      });
      
      proxyReq.on('error', (error) => {
        console.error('❌ Erro na requisição:', error);
        res.writeHead(500, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ error: 'Erro interno do proxy', message: error.message }));
        reject(error);
      });
      
      if (body) {
        proxyReq.write(body);
      }
      proxyReq.end();
    });
  } catch (error) {
    console.error('❌ Erro ao encaminhar requisição:', error);
    res.writeHead(500, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(JSON.stringify({ error: 'Erro interno do proxy', message: error.message }));
  }
}

// Criar servidor HTTP
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  
  console.log(`\n🔄 ${req.method} ${pathname}`);
  
  // Configurar CORS para requisições OPTIONS
  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey, Accept, Content-Length',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Max-Age': '86400'
    });
    res.end();
    return;
  }
  
  // Health check
  if (pathname === '/health' || pathname === '/') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(JSON.stringify({
      status: 'ok',
      service: 'Evolution API Proxy',
      timestamp: new Date().toISOString(),
      evolutionApiUrl: EVOLUTION_API_URL,
      hasApiKey: !!EVOLUTION_API_KEY
    }));
    return;
  }
  
  // Verificar se é uma requisição para o proxy da Evolution API
  if (pathname.startsWith('/evolution-proxy/')) {
    // Remover o prefixo /evolution-proxy
    const apiPath = pathname.replace('/evolution-proxy', '');
    
    // Coletar o corpo da requisição
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', async () => {
      await forwardToApi(req, res, apiPath, req.method, body);
    });
    
    req.on('error', (error) => {
      console.error('❌ Erro ao ler requisição:', error);
      res.writeHead(400, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({ error: 'Erro ao ler requisição', message: error.message }));
    });
    
    return;
  }
  
  // Rota não encontrada
  res.writeHead(404, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify({ error: 'Rota não encontrada' }));
});

// Iniciar servidor
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Servidor proxy da Evolution API rodando na porta ${PORT}`);
  console.log(`📡 Acesse: http://localhost:${PORT}/health`);
  console.log(`🔗 Proxy: http://localhost:${PORT}/evolution-proxy/`);
  
  // Salvar PID para facilitar o gerenciamento
  fs.writeFileSync(path.join(__dirname, 'evolution-proxy.pid'), process.pid.toString());
  console.log(`💾 PID salvo em evolution-proxy.pid: ${process.pid}`);
});

// Tratamento de erros
server.on('error', (error) => {
  console.error('❌ Erro no servidor:', error);
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Porta ${PORT} já está em uso. Verifique se outro processo está rodando.`);
  }
  process.exit(1);
});

// Tratamento de sinais para encerramento gracioso
process.on('SIGTERM', () => {
  console.log('\n🛑 Recebido SIGTERM, encerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n🛑 Recebido SIGINT, encerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

console.log('\n📋 Rotas disponíveis:');
console.log('  GET  /health - Status do proxy');
console.log('  *    /evolution-proxy/* - Proxy para Evolution API');
console.log('\n🔧 Para parar o servidor: Ctrl+C ou kill', process.pid);