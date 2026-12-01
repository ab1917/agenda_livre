const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'OK', message: 'Servidor HTTP nativo funcionando!' }));
});

server.listen(3002, '0.0.0.0', () => {
  console.log('Servidor HTTP nativo rodando na porta 3002');
});

server.on('error', (err) => {
  console.error('Erro no servidor:', err);
});