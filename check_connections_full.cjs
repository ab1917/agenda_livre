const fs = require('fs');
const json = JSON.parse(fs.readFileSync('/www/wwwroot/agenda_livre/n8n/Confimação Agendamento WhatsApp.json'));
for (const [source, targets] of Object.entries(json.connections)) {
    if (targets.main) {
        for (const target of targets.main[0]) {
            console.log(source, '->', target.node);
        }
    }
}
