#!/bin/bash

# Script para configurar UFW para permitir apenas Cloudflare nas portas 80/443
# MANTÉM SSH ABERTO PARA EVITAR LOCKOUT

echo "Configurando Firewall (UFW) para Cloudflare..."

# Resetar UFW (opcional, cuidado)
# ufw reset

# Padrão: Negar tudo que entra
ufw default deny incoming
ufw default allow outgoing

# Permitir SSH (ajuste a porta se não for 22)
ufw allow 22/tcp
# Se usar outra porta SSH, descomente e ajuste:
# ufw allow 2222/tcp

# Lista de IPs do Cloudflare (IPv4)
CF_IPV4=(
"173.245.48.0/20"
"103.21.244.0/22"
"103.22.200.0/22"
"103.31.4.0/22"
"141.101.64.0/18"
"108.162.192.0/18"
"190.93.240.0/20"
"188.114.96.0/20"
"197.234.240.0/22"
"198.41.128.0/17"
"162.158.0.0/15"
"104.16.0.0/13"
"104.24.0.0/14"
"172.64.0.0/13"
"131.0.72.0/22"
)

# Lista de IPs do Cloudflare (IPv6)
CF_IPV6=(
"2400:cb00::/32"
"2606:4700::/32"
"2803:f800::/32"
"2405:b500::/32"
"2405:8100::/32"
"2a06:98c0::/29"
"2c0f:f248::/32"
)

# Adicionar regras para IPv4
for ip in "${CF_IPV4[@]}"; do
    ufw allow from "$ip" to any port 80 proto tcp
    ufw allow from "$ip" to any port 443 proto tcp
done

# Adicionar regras para IPv6
for ip in "${CF_IPV6[@]}"; do
    ufw allow from "$ip" to any port 80 proto tcp
    ufw allow from "$ip" to any port 443 proto tcp
done

echo "Regras do Cloudflare adicionadas."
echo "Habilitando UFW..."
# ufw enable

echo "Concluído! Verifique com 'ufw status' antes de fechar a sessão."
