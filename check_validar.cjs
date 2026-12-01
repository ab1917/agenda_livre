const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
const validar = json.nodes.find(n => n.name === 'Validar Agendamento');
console.log('Validar Agendamento node exists:', !!validar);
const conexao = json.nodes.find(n => n.name === 'Buscar Conexão WhatsApp');
console.log('Conexao node filter:', JSON.stringify(conexao.parameters.filters, null, 2));
