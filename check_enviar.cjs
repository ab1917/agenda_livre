const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
const enviar = json.nodes.find(n => n.name === 'Enviar texto');
console.log(JSON.stringify(enviar, null, 2));
