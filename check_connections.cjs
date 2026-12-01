const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));

console.log("Connections to Buscar Conexão WhatsApp:");
for (const [source, targets] of Object.entries(json.connections)) {
    if (targets.main) {
        for (const target of targets.main[0]) {
            if (target.node === 'Buscar Conexão WhatsApp') {
                console.log(source, '-> Buscar Conexão WhatsApp');
            }
        }
    }
}
