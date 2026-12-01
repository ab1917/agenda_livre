// Função de validação para o fluxo n8n
// Adicione este código em um nó Function no início do fluxo, logo após o webhook

// Validação básica dos campos obrigatórios
if (!$json.event) {
  throw new Error("Campo 'event' não enviado no webhook.");
}

// Validação específica para CONNECTION_UPDATE
if ($json.event === 'CONNECTION_UPDATE') {
  if (!$json.data) {
    throw new Error("Campo 'data' não enviado no webhook para evento CONNECTION_UPDATE.");
  }
  
  try {
    const data = JSON.parse($json.data);
    if (data.state === undefined) {
      throw new Error("Campo 'state' não encontrado em 'data' para evento CONNECTION_UPDATE.");
    }
  } catch (error) {
    throw new Error(`Erro ao processar 'data': ${error.message}`);
  }
}

// Validação específica para QRCODE_UPDATED
if ($json.event === 'QRCODE_UPDATED') {
  if (!$json.data) {
    throw new Error("Campo 'data' não enviado no webhook para evento QRCODE_UPDATED.");
  }
  
  try {
    const data = JSON.parse($json.data);
    if (!data.qrcode || !data.qrcode.base64) {
      throw new Error("Campo 'qrcode.base64' não encontrado em 'data' para evento QRCODE_UPDATED.");
    }
  } catch (error) {
    throw new Error(`Erro ao processar 'data': ${error.message}`);
  }
}

// Se tudo estiver ok, retorna os itens para continuar o fluxo
return items;
