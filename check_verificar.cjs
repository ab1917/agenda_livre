const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
const vrl = json.nodes.find(n => n.name === 'Verificar Resultado Lista');
console.log("Verificar Resultado Lista:");
console.log(JSON.stringify(vrl, null, 2));

const vec = json.nodes.find(n => n.name === 'Verificar E-mail Cliente');
console.log("Verificar E-mail Cliente:");
console.log(JSON.stringify(vec, null, 2));
