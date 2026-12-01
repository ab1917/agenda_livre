# Definir as variáveis de configuração SMTP
$smtpServer = "mail.ab7digital.com.br"
$smtpPort = 465  # Use 587 se 465 não funcionar
$smtpUser = "no-reply@ab7digital.com.br"
$smtpPass = "Z8]W2#2m5mK0"  # Senha fornecida

# Definir informações do email
$From = "no-reply@ab7digital.com.br"
$To = "comercial@safetybr79.com.br"  # Email de destino fornecido
$Subject = "Teste SMTP Supabase"
$Body = "Este é um teste de conexão SMTP para o Supabase."

# Criar o objeto SMTP
$SMTPClient = New-Object Net.Mail.SmtpClient($smtpServer, $smtpPort)
$SMTPClient.EnableSsl = $true
$SMTPClient.Credentials = New-Object System.Net.NetworkCredential($smtpUser, $smtpPass)

# Tentar enviar o email
try { 
    $SMTPClient.Send($From, $To, $Subject, $Body) 
    Write-Host "Email enviado com sucesso!" 
} catch { 
    Write-Host "Erro ao enviar email: $_" 
}