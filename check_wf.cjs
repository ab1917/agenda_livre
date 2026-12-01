const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
const nodes = json.nodes.map(n => n.name);
console.log("Nodes:", nodes.join(', '));
