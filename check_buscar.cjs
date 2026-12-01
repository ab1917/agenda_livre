const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
const node = json.nodes.find(n => n.name === 'Buscar Conexão WhatsApp');
console.log(JSON.stringify(node.parameters, null, 2));
