const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
const prep = json.nodes.find(n => n.name === 'Preparar Mensagem Confirmação');
console.log(prep.parameters.functionCode);
