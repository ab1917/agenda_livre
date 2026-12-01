/**
 * Proxy para PagBank API
 * Necessário porque o PagBank exige whitelist de IP e o Supabase Edge Functions
 * não tem IP estático. Este proxy roda no VPS com IP fixo (91.108.124.160).
 * 
 * Porta: 3099
 * Iniciar: pm2 start pagbank-proxy.js --name pagbank-proxy
 */

const http = require('http');
const https = require('https');

const PORT = 3099;
// Chave secreta para autenticar chamadas da edge function
const PROXY_SECRET = process.env.PAGBANK_PROXY_SECRET || 'pb_proxy_secret_voceagenda_2026';

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, x-proxy-secret');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.writeHead(405);
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  // Verificar secret
  const secret = req.headers['x-proxy-secret'];
  if (secret !== PROXY_SECRET) {
    res.writeHead(401);
    res.end(JSON.stringify({ error: 'Unauthorized' }));
    return;
  }

  // Ler body
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', async () => {
    try {
      const { token, endpoint, payload } = JSON.parse(body);

      if (!token || !endpoint || !payload) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'token, endpoint e payload são obrigatórios' }));
        return;
      }

      const url = new URL(`https://api.pagseguro.com${endpoint}`);
      const postData = JSON.stringify(payload);

      const options = {
        hostname: url.hostname,
        path: url.pathname,
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
      };

      const pbReq = https.request(options, (pbRes) => {
        let data = '';
        pbRes.on('data', chunk => data += chunk);
        pbRes.on('end', () => {
          res.writeHead(pbRes.statusCode, { 'Content-Type': 'application/json' });
          res.end(data);
        });
      });

      pbReq.on('error', (err) => {
        console.error('Erro ao chamar PagBank:', err);
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      });

      pbReq.write(postData);
      pbReq.end();

    } catch (err) {
      console.error('Erro no proxy:', err);
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`PagBank proxy rodando na porta ${PORT}`);
});
