<?php
/**
 * Proxy para redirecionar requisições diretamente para a Evolution API
 * 
 * Este arquivo deve ser colocado na raiz do servidor web
 */

// Habilitar relatório de erros
ini_set('display_errors', 1);
error_reporting(E_ALL);

// Configurações
$evolution_api_url = 'https://evo.ab7digital.com.br';
$evolution_api_key = '429683C4C977415CAAFCCE10F7D57E11';

// Configurar cabeçalhos CORS para permitir requisições do frontend
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Responder imediatamente para requisições OPTIONS (preflight CORS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Obter o caminho da requisição
$request_uri = $_SERVER['REQUEST_URI'];

// Verificar se a requisição é para a função evolution-proxy ou para o proxy direto
if (strpos($request_uri, '/functions/v1/evolution-proxy/') !== false || strpos($request_uri, '/evolution-proxy/') !== false) {
    // Extrair o caminho após o prefixo do proxy
    if (strpos($request_uri, '/functions/v1/evolution-proxy/') !== false) {
        $path = substr($request_uri, strpos($request_uri, '/functions/v1/evolution-proxy/') + strlen('/functions/v1/evolution-proxy/'));
    } else if (strpos($request_uri, '/evolution-proxy/') !== false) {
        $path = substr($request_uri, strpos($request_uri, '/evolution-proxy/') + strlen('/evolution-proxy/'));
    } else {
        // Caso de fallback, não deve ocorrer devido à condição if anterior
        $path = '';
    }
    
    // Construir a URL de destino na Evolution API
    $target_url = $evolution_api_url . '/' . $path;
    
    // Obter o método HTTP
    $method = $_SERVER['REQUEST_METHOD'];
    
    // Obter os cabeçalhos da requisição
    $headers = getallheaders();
    $request_headers = [];
    foreach ($headers as $key => $value) {
        if (strtolower($key) != 'host' && strtolower($key) != 'content-length') {
            $request_headers[] = "$key: $value";
        }
    }
    $request_headers[] = "Content-Type: application/json";
    $request_headers[] = "apikey: $evolution_api_key";
    $request_headers[] = "Accept: application/json";
    
    // Obter o corpo da requisição
    $request_body = file_get_contents('php://input');
    
    // Inicializar cURL
    $ch = curl_init();
    
    // Configurar opções do cURL
    curl_setopt($ch, CURLOPT_URL, $target_url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $request_headers);
    
    // Adicionar corpo da requisição para métodos POST, PUT, etc.
    if ($method == 'POST' || $method == 'PUT' || $method == 'PATCH') {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $request_body);
    }
    
    // Executar a requisição
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $content_type = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
    
    // Verificar erros
    if (curl_errno($ch)) {
        header('HTTP/1.1 500 Internal Server Error');
        echo json_encode([
            'error' => 'Erro no proxy: ' . curl_error($ch),
            'target_url' => $target_url,
            'method' => $method,
            'request_body' => $request_body
        ]);
        exit;
    }
    
    // Fechar a conexão cURL
    curl_close($ch);
    
    // Definir o código de status HTTP
    http_response_code($http_code);
    
    // Definir o tipo de conteúdo da resposta
    if ($content_type) {
        header("Content-Type: $content_type");
    } else {
        header("Content-Type: application/json");
    }
    
    // Enviar a resposta
    echo $response;
    exit;
} else {
    // Não é uma requisição para o proxy
    header('HTTP/1.1 404 Not Found');
    echo json_encode(['error' => 'Endpoint não encontrado']);
    exit;
}
