# Configuração da Evolution API para Agenda Livre

Este guia explica como configurar a Evolution API para integração com o n8n e o Agenda Livre para envio de mensagens de WhatsApp.

## Pré-requisitos

- Servidor com Docker instalado
- Domínio configurado para a Evolution API (`evo.ab7digital.com.br`)
- Acesso ao n8n configurado (`n8n.ab7digital.com.br`)

## Instalação da Evolution API

### 1. Clonar o Repositório

```bash
# Conecte-se ao servidor via SSH
ssh usuario@seu-servidor

# Clone o repositório da Evolution API
git clone https://github.com/EvolutionAPI/evolution-api.git

# Entre no diretório
cd evolution-api
```

### 2. Configurar o Arquivo .env

```bash
# Copiar o arquivo de exemplo
cp .env.example .env

# Editar o arquivo .env
nano .env
```

Configure as seguintes variáveis:

```
# Configurações Básicas
PORT=8080
HOST=0.0.0.0
DOMAIN=evo.ab7digital.com.br

# Configurações de Segurança
AUTHENTICATION=true
AUTHENTICATION_TYPE=apikey
AUTHENTICATION_API_KEY=sua_chave_api_segura_aqui
AUTHENTICATION_JWT_EXPIRIN=0
AUTHENTICATION_JWT_SECRET=seu_jwt_secret_aqui

# Configurações de Webhook
WEBHOOK_GLOBAL_URL=https://n8n.ab7digital.com.br/webhook/evolution-api/messages
WEBHOOK_GLOBAL_ENABLED=true

# Configurações de Instância
INSTANCE_MAX_RETRY_QR=5
INSTANCE_KEEP_ALIVE_INTERVAL=15000
INSTANCE_DELETE_INTERVAL=3600000
```

### 3. Iniciar com Docker Compose

Crie um arquivo `docker-compose.yml`:

```bash
nano docker-compose.yml
```

Adicione o seguinte conteúdo:

```yaml
version: '3'

services:
  evolution-api:
    image: evolutionapi/evolution-api:latest
    container_name: evolution-api
    restart: always
    ports:
      - "8080:8080"
    volumes:
      - ./instances:/evolution/instances
      - ./.env:/evolution/.env
    networks:
      - evolution-network

  nginx:
    image: nginx:alpine
    container_name: evolution-nginx
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d
      - ./nginx/certbot/conf:/etc/letsencrypt
      - ./nginx/certbot/www:/var/www/certbot
    depends_on:
      - evolution-api
    networks:
      - evolution-network

networks:
  evolution-network:
    driver: bridge
```

### 4. Configurar o Nginx

Crie os diretórios necessários:

```bash
mkdir -p nginx/conf.d
mkdir -p nginx/certbot/conf
mkdir -p nginx/certbot/www
```

Crie o arquivo de configuração do Nginx:

```bash
nano nginx/conf.d/evolution-api.conf
```

Adicione o seguinte conteúdo:

```nginx
server {
    listen 80;
    server_name evo.ab7digital.com.br;
    
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    
    location / {
        return 301 https://$host$request_uri;
    }
}

server {
    listen 443 ssl;
    server_name evo.ab7digital.com.br;
    
    ssl_certificate /etc/letsencrypt/live/evo.ab7digital.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/evo.ab7digital.com.br/privkey.pem;
    
    location / {
        proxy_pass http://evolution-api:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 5. Configurar SSL com Certbot

```bash
# Instalar Certbot
sudo apt-get update
sudo apt-get install certbot

# Obter certificado SSL
sudo certbot certonly --standalone -d evo.ab7digital.com.br
```

Copie os certificados para o diretório do Nginx:

```bash
sudo cp /etc/letsencrypt/live/evo.ab7digital.com.br/fullchain.pem nginx/certbot/conf/fullchain.pem
sudo cp /etc/letsencrypt/live/evo.ab7digital.com.br/privkey.pem nginx/certbot/conf/privkey.pem
```

### 6. Iniciar os Containers

```bash
docker-compose up -d
```

## Configuração da Instância do WhatsApp

### 1. Criar uma Nova Instância

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/instance/create" \
  -H "Content-Type: application/json" \
  -H "apikey: sua_chave_api_segura_aqui" \
  -d '{
    "instanceName": "default",
    "token": "seu_token_seguro_aqui",
    "qrcode": true
  }'
```

### 2. Conectar o WhatsApp

1. Acesse o QR Code gerado:
   ```
   https://evo.ab7digital.com.br/instance/qrcode?key=default
   ```

2. Escaneie o QR Code com o WhatsApp do número que será usado para enviar as mensagens

3. Verifique o status da conexão:
   ```bash
   curl -X GET \
     "https://evo.ab7digital.com.br/instance/connectionState?key=default" \
     -H "apikey: sua_chave_api_segura_aqui"
   ```

### 3. Configurar Webhook para Receber Mensagens

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/webhook/set" \
  -H "Content-Type: application/json" \
  -H "apikey: sua_chave_api_segura_aqui" \
  -d '{
    "instanceName": "default",
    "url": "https://n8n.ab7digital.com.br/webhook/evolution-api/messages",
    "events": ["messages.upsert", "messages.update", "qr", "connection.update"]
  }'
```

## Testando a Integração

### 1. Enviar uma Mensagem de Teste

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/message/sendText/default" \
  -H "Content-Type: application/json" \
  -H "apikey: sua_chave_api_segura_aqui" \
  -d '{
    "number": "5511999999999",
    "options": {
      "delay": 1200
    },
    "textMessage": {
      "text": "Mensagem de teste da Evolution API para o Agenda Livre"
    }
  }'
```

### 2. Verificar o Log de Mensagens

```bash
curl -X GET \
  "https://evo.ab7digital.com.br/message/list/default?limit=10" \
  -H "apikey: sua_chave_api_segura_aqui"
```

## Integração com o n8n

Para que o n8n possa enviar mensagens através da Evolution API, configure o nó HTTP Request no n8n com os seguintes parâmetros:

- **URL**: `https://evo.ab7digital.com.br/message/sendText/default`
- **Method**: POST
- **Headers**:
  ```json
  {
    "Content-Type": "application/json",
    "apikey": "sua_chave_api_segura_aqui"
  }
  ```
- **Body**:
  ```json
  {
    "number": "{{$json.client_phone}}",
    "options": {
      "delay": 1200
    },
    "textMessage": {
      "text": "Sua mensagem personalizada aqui"
    }
  }
  ```

## Manutenção e Monitoramento

### Reiniciar a Instância se Necessário

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/instance/restart" \
  -H "Content-Type: application/json" \
  -H "apikey: sua_chave_api_segura_aqui" \
  -d '{
    "instanceName": "default"
  }'
```

### Verificar Logs do Container

```bash
docker logs -f evolution-api
```

### Backup das Instâncias

```bash
# Criar backup
tar -czvf evolution-backup-$(date +%Y%m%d).tar.gz instances/

# Restaurar backup
tar -xzvf evolution-backup-20250612.tar.gz
```
