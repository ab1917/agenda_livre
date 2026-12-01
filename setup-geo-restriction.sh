#!/bin/bash

# Script para configurar restrição geográfica por IP (apenas Brasil)
# Este script deve ser executado como root

echo "=== Configuração de Restrição Geográfica - Brasil Apenas ==="
echo

# Verificar se está executando como root
if [ "$EUID" -ne 0 ]; then
    echo "Este script deve ser executado como root (sudo)"
    exit 1
fi

# Função para detectar o servidor web
detect_webserver() {
    if systemctl is-active --quiet nginx; then
        echo "nginx"
    elif systemctl is-active --quiet apache2; then
        echo "apache"
    elif systemctl is-active --quiet httpd; then
        echo "apache"
    else
        echo "unknown"
    fi
}

WEBSERVER=$(detect_webserver)
echo "Servidor web detectado: $WEBSERVER"
echo

# Configuração para Nginx
if [ "$WEBSERVER" = "nginx" ]; then
    echo "Configurando Nginx com GeoIP2..."
    
    # Instalar módulo geoip2 para nginx
    apt-get update
    apt-get install -y nginx-module-geoip2 geoip-database libmaxminddb0 libmaxminddb-dev mmdb-bin
    
    # Baixar banco de dados GeoLite2
    mkdir -p /usr/share/GeoIP
    cd /usr/share/GeoIP
    
    # Baixar GeoLite2-Country database (gratuito)
    wget -O GeoLite2-Country.mmdb.gz "https://download.maxmind.com/app/geoip_download?edition_id=GeoLite2-Country&license_key=YOUR_LICENSE_KEY&suffix=tar.gz"
    
    echo "ATENÇÃO: Você precisa de uma chave de licença gratuita da MaxMind."
    echo "1. Registre-se em: https://www.maxmind.com/en/geolite2/signup"
    echo "2. Obtenha sua chave de licença"
    echo "3. Substitua 'YOUR_LICENSE_KEY' no comando wget acima"
    echo
    
    # Adicionar configuração ao nginx.conf
    if ! grep -q "geoip2" /etc/nginx/nginx.conf; then
        sed -i '/http {/a\\tload_module modules/ngx_http_geoip2_module.so;' /etc/nginx/nginx.conf
        sed -i '/http {/a\\tgeoip2 /usr/share/GeoIP/GeoLite2-Country.mmdb {\n\t\t$geoip2_country_code country iso_code;\n\t}' /etc/nginx/nginx.conf
    fi
    
    echo "Configuração do Nginx concluída."
    echo "Reinicie o Nginx: systemctl restart nginx"
    
fi

# Configuração para Apache
if [ "$WEBSERVER" = "apache" ]; then
    echo "Configurando Apache com GeoIP2..."
    
    # Instalar módulo geoip2 para apache
    apt-get update
    apt-get install -y libapache2-mod-geoip2 geoip-database libmaxminddb0 libmaxminddb-dev mmdb-bin
    
    # Habilitar módulo
    a2enmod geoip2
    a2enmod headers
    
    # Baixar banco de dados GeoLite2
    mkdir -p /usr/share/GeoIP
    cd /usr/share/GeoIP
    
    echo "ATENÇÃO: Você precisa de uma chave de licença gratuita da MaxMind."
    echo "1. Registre-se em: https://www.maxmind.com/en/geolite2/signup"
    echo "2. Baixe manualmente o arquivo GeoLite2-Country.mmdb"
    echo "3. Coloque o arquivo em /usr/share/GeoIP/GeoLite2-Country.mmdb"
    echo
    
    echo "Configuração do Apache concluída."
    echo "Reinicie o Apache: systemctl restart apache2"
    
fi

echo
echo "=== Configuração Concluída ==="
echo
echo "PRÓXIMOS PASSOS:"
echo "1. Obtenha uma chave de licença gratuita da MaxMind"
echo "2. Baixe o banco de dados GeoLite2-Country.mmdb"
echo "3. Reinicie o servidor web"
echo "4. Teste o acesso de diferentes países"
echo
echo "IMPORTANTE:"
echo "- A restrição geográfica pode afetar usuários legítimos usando VPN"
echo "- Considere implementar uma lista de IPs permitidos para casos especiais"
echo "- Monitore os logs para verificar bloqueios"
echo

# Criar script de teste
cat > /www/wwwroot/agenda_livre/test-geo-restriction.php << 'EOF'
<?php
// Script de teste para verificar a geolocalização
header('Content-Type: application/json');

$ip = $_SERVER['REMOTE_ADDR'];
$country = isset($_SERVER['GEOIP_COUNTRY_CODE']) ? $_SERVER['GEOIP_COUNTRY_CODE'] : 'Unknown';
$allowed = ($country === 'BR');

echo json_encode([
    'ip' => $ip,
    'country' => $country,
    'allowed' => $allowed,
    'message' => $allowed ? 'Acesso permitido' : 'Acesso bloqueado - apenas Brasil'
]);
?>
EOF

echo "Script de teste criado em: /www/wwwroot/agenda_livre/test-geo-restriction.php"
echo "Acesse: http://seu-dominio.com/test-geo-restriction.php para testar"