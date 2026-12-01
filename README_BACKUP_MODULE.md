# Módulo de Backup de Configuração Nginx

## Visão Geral

O `nginx-backup-module.sh` é um módulo reutilizável em Bash que fornece funções robustas para gerenciar backups de arquivos de configuração do Nginx. Ele implementa as funcionalidades necessárias para o **Requirement 8.2** da spec `security-headers-cleanup`.

## Características

- ✅ Criação de backups com timestamp automático
- ✅ Cálculo e verificação de hash SHA256 para garantir integridade
- ✅ Restauração de backups com verificação de integridade
- ✅ Listagem de backups disponíveis com informações detalhadas
- ✅ Limpeza automática de backups antigos
- ✅ Backup de segurança antes de restaurar
- ✅ Metadados armazenados para cada backup
- ✅ Output colorido e informativo
- ✅ Tratamento robusto de erros

## Instalação

```bash
# Copiar o módulo para um local acessível
cp nginx-backup-module.sh /usr/local/lib/nginx-backup-module.sh

# Ou manter no diretório do projeto
chmod +x nginx-backup-module.sh
```

## Uso Básico

### Importar o Módulo

```bash
#!/bin/bash
source ./nginx-backup-module.sh

# Opcional: configurar diretório de backups
export BACKUP_DIR="/etc/nginx/backups"
```

### Criar Backup

```bash
# Criar backup de um arquivo
backup_path=$(create_backup "/etc/nginx/sites-available/mysite.conf")

# Verificar se foi bem-sucedido
if [ $? -eq 0 ]; then
    echo "Backup criado: $backup_path"
else
    echo "Falha ao criar backup"
    exit 1
fi
```

### Restaurar Backup

```bash
# Restaurar o backup mais recente
restore_backup "/etc/nginx/sites-available/mysite.conf"

# Restaurar um backup específico por timestamp
restore_backup "/etc/nginx/sites-available/mysite.conf" "20240122_153045"
```

### Listar Backups

```bash
# Listar backups de um arquivo específico
list_backups "/etc/nginx/sites-available/mysite.conf"

# Listar todos os backups
list_backups
```

### Verificar Integridade

```bash
# Verificar integridade de um backup
verify_backup_integrity "/etc/nginx/backups/mysite.conf.backup.20240122_153045"
```

### Limpar Backups Antigos

```bash
# Manter apenas os 5 backups mais recentes
cleanup_old_backups "/etc/nginx/sites-available/mysite.conf" 5

# Manter apenas os 3 backups mais recentes
cleanup_old_backups "/etc/nginx/sites-available/mysite.conf" 3
```

## Funções Disponíveis

### `ensure_backup_directory()`

Cria o diretório de backups se não existir.

**Retorna:**
- `0` - Sucesso
- `1` - Falha ao criar diretório

### `calculate_hash(arquivo)`

Calcula o hash SHA256 de um arquivo.

**Parâmetros:**
- `$1` - Caminho do arquivo

**Output:**
- Hash SHA256 (stdout)

**Retorna:**
- `0` - Sucesso
- `1` - Arquivo não existe ou erro ao calcular hash

### `create_backup(arquivo)`

Cria backup de um arquivo de configuração com timestamp.

**Parâmetros:**
- `$1` - Caminho do arquivo original

**Output:**
- Mensagens de status (stderr)
- Caminho do backup criado (stdout na última linha)

**Retorna:**
- `0` - Sucesso
- `1` - Falha

**Exemplo:**
```bash
backup_path=$(create_backup "/etc/nginx/sites-available/mysite.conf")
```

### `restore_backup(arquivo, [timestamp])`

Restaura um backup para o arquivo original.

**Parâmetros:**
- `$1` - Caminho do arquivo original
- `$2` - Timestamp do backup (opcional, usa o mais recente se não fornecido)

**Retorna:**
- `0` - Sucesso
- `1` - Falha

**Exemplo:**
```bash
# Restaurar backup mais recente
restore_backup "/etc/nginx/sites-available/mysite.conf"

# Restaurar backup específico
restore_backup "/etc/nginx/sites-available/mysite.conf" "20240122_153045"
```

### `list_backups([arquivo])`

Lista todos os backups disponíveis.

**Parâmetros:**
- `$1` - Caminho do arquivo original (opcional)

**Output:**
- Lista formatada de backups (stdout)

**Retorna:**
- `0` - Sucesso
- `1` - Nenhum backup encontrado

**Exemplo:**
```bash
# Listar backups de um arquivo específico
list_backups "/etc/nginx/sites-available/mysite.conf"

# Listar todos os backups
list_backups
```

### `cleanup_old_backups(arquivo, [quantidade])`

Remove backups antigos, mantendo apenas os N mais recentes.

**Parâmetros:**
- `$1` - Caminho do arquivo original
- `$2` - Número de backups a manter (padrão: 5)

**Retorna:**
- `0` - Sucesso
- `1` - Falha

**Exemplo:**
```bash
# Manter apenas os 5 backups mais recentes
cleanup_old_backups "/etc/nginx/sites-available/mysite.conf" 5
```

### `verify_backup_integrity(backup)`

Verifica a integridade de um backup comparando com hash armazenado.

**Parâmetros:**
- `$1` - Caminho do arquivo de backup

**Retorna:**
- `0` - Integridade OK
- `1` - Integridade comprometida ou erro

**Exemplo:**
```bash
verify_backup_integrity "/etc/nginx/backups/mysite.conf.backup.20240122_153045"
```

## Estrutura de Arquivos

### Arquivo de Backup

Formato: `{nome_original}.backup.{timestamp}`

Exemplo: `voceagenda.app.conf.backup.20240122_153045`

### Arquivo de Metadados

Formato: `{nome_backup}.meta`

Exemplo: `voceagenda.app.conf.backup.20240122_153045.meta`

**Conteúdo:**
```
original_path=/etc/nginx/sites-available/voceagenda.app.conf
backup_path=/etc/nginx/backups/voceagenda.app.conf.backup.20240122_153045
timestamp=20240122_153045
sha256=a74e4d446246ed23f8c9c6b8e5d1234567890abcdef1234567890abcdef12345
created_at=2024-01-22T15:30:45-03:00
```

## Exemplo Completo

```bash
#!/bin/bash

# Importar módulo
source ./nginx-backup-module.sh

# Configurar diretório de backups
export BACKUP_DIR="/etc/nginx/backups"

# Arquivo de configuração
NGINX_CONFIG="/etc/nginx/sites-available/voceagenda.app.conf"

# 1. Criar backup
echo "Criando backup..."
backup_path=$(create_backup "$NGINX_CONFIG")
if [ $? -ne 0 ]; then
    echo "Erro ao criar backup"
    exit 1
fi

# 2. Modificar configuração
echo "Modificando configuração..."
# ... suas modificações aqui ...

# 3. Validar
echo "Validando configuração..."
if ! nginx -t 2>&1 | grep -q "successful"; then
    echo "Configuração inválida! Restaurando backup..."
    restore_backup "$NGINX_CONFIG"
    exit 1
fi

# 4. Aplicar
echo "Aplicando mudanças..."
systemctl reload nginx

# 5. Limpar backups antigos
cleanup_old_backups "$NGINX_CONFIG" 5

echo "Concluído!"
```

## Variáveis de Ambiente

### `BACKUP_DIR`

Define o diretório onde os backups serão armazenados.

**Padrão:** `/etc/nginx/backups`

**Exemplo:**
```bash
export BACKUP_DIR="/var/backups/nginx"
```

## Segurança

- O diretório de backups é criado com permissões `700` (apenas root pode acessar)
- Cada backup tem seu hash SHA256 calculado e armazenado
- A integridade é verificada antes de restaurar
- Um backup de segurança é criado antes de qualquer restauração

## Tratamento de Erros

O módulo implementa tratamento robusto de erros:

- Verifica se o arquivo original existe antes de criar backup
- Verifica se o backup foi criado corretamente
- Compara hashes para garantir integridade
- Cria backup de segurança antes de restaurar
- Verifica integridade do backup antes de restaurar
- Retorna códigos de erro apropriados

## Testes

Execute o script de teste para verificar todas as funcionalidades:

```bash
./test-backup-module.sh
```

O script de teste verifica:
- ✅ Criação de backup
- ✅ Cálculo de hash
- ✅ Listagem de backups
- ✅ Verificação de integridade
- ✅ Restauração de backup
- ✅ Limpeza de backups antigos

## Requisitos

- Bash 4.0+
- `sha256sum` ou `shasum` (para cálculo de hash)
- `find`, `grep`, `sort` (utilitários padrão Unix)

## Compatibilidade

Testado em:
- Ubuntu 20.04+
- Debian 10+
- CentOS 7+
- macOS (com GNU coreutils)

## Licença

Este módulo faz parte do projeto security-headers-cleanup.

## Autor

Desenvolvido para o projeto voceagenda.app

## Changelog

### v1.0.0 (2024-01-22)
- Implementação inicial
- Todas as funcionalidades do Requirement 8.2
- Testes completos
- Documentação completa
