#!/bin/bash

echo "Removendo regras genéricas (ALLOW Anywhere) para 80 e 443..."
echo "Isso é necessário para que a restrição ao Cloudflare funcione corretamente."

# Remover regras IPv4
ufw delete allow 80/tcp
ufw delete allow 443

# Remover regras IPv6 (se existirem explicitamente como allow anywhere)
ufw delete allow 80/tcp
ufw delete allow 443/tcp

# O comando acima pode falhar se a regra não existir, o que é normal.
# O importante é garantir que não existam regras "ALLOW Anywhere" para essas portas.

echo "Verificando status final..."
ufw status | grep -E "80|443"

echo "Se você ainda ver '80/tcp ALLOW Anywhere', por favor remova manualmente com 'ufw delete <numero_da_regra>'."
