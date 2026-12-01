# Restrição Geográfica - Apenas Brasil

Este documento explica como implementar restrição de acesso baseada em geolocalização para permitir apenas IPs do Brasil.

## 📋 Visão Geral

A restrição geográfica foi implementada em duas camadas:

1. **Nginx** - Configuração no arquivo `agenda_livre.conf`
2. **Apache** - Configuração no arquivo `.htaccess`

## 🚀 Implementação Rápida

### Passo 1: Execute o Script de Configuração

```bash
sudo ./setup-geo-restriction.sh
```

### Passo 2: Obtenha a Licença MaxMind (Gratuita)

1. Registre-se em: https://www.maxmind.com/en/geolite2/signup
2. Obtenha sua chave de licença gratuita
3. Baixe o banco de dados GeoLite2-Country

### Passo 3: Configure o Banco de Dados

```bash
# Baixar e extrair o banco de dados
wget "https://download.maxmind.com/app/geoip_download?edition_id=GeoLite2-Country&license_key=SUA_CHAVE&suffix=tar.gz" -O GeoLite2-Country.tar.gz
tar -xzf GeoLite2-Country.tar.gz
sudo cp GeoLite2-Country_*/GeoLite2-Country.mmdb /usr/share/GeoIP/
```

## ⚙️ Configuração Manual

### Para Nginx

1. **Instalar módulo GeoIP2:**
```bash
sudo apt-get install nginx-module-geoip2 geoip-database libmaxminddb0
```

2. **Adicionar ao nginx.conf:**
```nginx
http {
    load_module modules/ngx_http_geoip2_module.so;
    
    geoip2 /usr/share/GeoIP/GeoLite2-Country.mmdb {
        $geoip2_country_code country iso_code;
    }
}
```

3. **Configuração já aplicada em `agenda_livre.conf`:**
```nginx
if ($geoip2_country_code != "BR") {
    return 403 "Acesso restrito ao Brasil";
}
```

### Para Apache

1. **Instalar módulo GeoIP2:**
```bash
sudo apt-get install libapache2-mod-geoip2
sudo a2enmod geoip2
sudo a2enmod headers
```

2. **Configuração já aplicada em `.htaccess`:**
```apache
<IfModule mod_geoip2.c>
    GeoIP2Enable On
    GeoIP2DBFile /usr/share/GeoIP/GeoLite2-Country.mmdb
    
    SetEnvIf GEOIP_COUNTRY_CODE ^(?!BR$) BlockCountry
    
    <RequireAll>
        Require all granted
        Require not env BlockCountry
    </RequireAll>
</IfModule>
```

## 🧪 Teste da Configuração

### Usando o Script de Teste

Acesse: `http://seu-dominio.com/test-geo-restriction.php`

Retorno esperado para IPs do Brasil:
```json
{
    "ip": "200.xxx.xxx.xxx",
    "country": "BR",
    "allowed": true,
    "message": "Acesso permitido"
}
```

### Teste Manual com cURL

```bash
# Teste local (deve funcionar se o servidor estiver no Brasil)
curl -I http://seu-dominio.com

# Teste com proxy/VPN de outro país (deve retornar 403)
curl -I --proxy proxy-internacional:porta http://seu-dominio.com
```

## 📊 Monitoramento

### Logs do Nginx
```bash
sudo tail -f /var/log/nginx/access.log | grep "403"
```

### Logs do Apache
```bash
sudo tail -f /var/log/apache2/access.log | grep "403"
```

## ⚠️ Considerações Importantes

### Limitações

1. **VPNs e Proxies**: Usuários brasileiros usando VPN internacional serão bloqueados
2. **Precisão**: A geolocalização por IP não é 100% precisa
3. **Manutenção**: O banco de dados GeoIP2 deve ser atualizado regularmente

### Alternativas e Melhorias

1. **Lista de IPs Permitidos**: Para casos especiais
```nginx
# Adicionar ao nginx
allow 192.168.1.0/24;  # IP específico sempre permitido
```

2. **Página de Erro Personalizada**:
```nginx
error_page 403 /403-geo-blocked.html;
```

3. **Logging Detalhado**:
```nginx
log_format geo_log '$remote_addr - $geoip2_country_code [$time_local] "$request"';
access_log /var/log/nginx/geo_access.log geo_log;
```

## 🔄 Atualização do Banco de Dados

Crie um cron job para atualizar automaticamente:

```bash
# Adicionar ao crontab (crontab -e)
0 2 * * 1 /usr/local/bin/update-geoip-db.sh
```

Script de atualização:
```bash
#!/bin/bash
# /usr/local/bin/update-geoip-db.sh
cd /tmp
wget "https://download.maxmind.com/app/geoip_download?edition_id=GeoLite2-Country&license_key=SUA_CHAVE&suffix=tar.gz" -O GeoLite2-Country.tar.gz
tar -xzf GeoLite2-Country.tar.gz
cp GeoLite2-Country_*/GeoLite2-Country.mmdb /usr/share/GeoIP/
systemctl reload nginx  # ou apache2
rm -rf /tmp/GeoLite2-Country*
```

## 🆘 Solução de Problemas

### Erro: Módulo não encontrado
```bash
# Verificar se o módulo está instalado
nginx -V 2>&1 | grep -o with-http_geoip2_module
# ou
apache2ctl -M | grep geoip
```

### Erro: Banco de dados não encontrado
```bash
# Verificar se o arquivo existe
ls -la /usr/share/GeoIP/GeoLite2-Country.mmdb

# Verificar permissões
sudo chown www-data:www-data /usr/share/GeoIP/GeoLite2-Country.mmdb
sudo chmod 644 /usr/share/GeoIP/GeoLite2-Country.mmdb
```

### Teste de Conectividade
```bash
# Testar resolução de país para um IP
mmdbinspect --db /usr/share/GeoIP/GeoLite2-Country.mmdb --ip 8.8.8.8
```

## 📞 Suporte

Para problemas ou dúvidas:
1. Verifique os logs do servidor web
2. Teste com o script `test-geo-restriction.php`
3. Confirme se o banco de dados GeoIP2 está atualizado
4. Verifique se os módulos necessários estão habilitados

---

**Nota**: Esta implementação bloqueia efetivamente o acesso de IPs não brasileiros, mas considere as implicações para usuários legítimos que possam estar viajando ou usando VPNs.