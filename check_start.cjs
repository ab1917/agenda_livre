const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
const validar = json.nodes.find(n => n.name === 'Validar Agendamento');
console.log(validar);
