# 📱 Tutorial: Como Configurar PagBank no VocêAgenda

## 🎯 O que você vai conseguir

Após seguir este tutorial, seus clientes poderão pagar online via PIX ou Cartão de Crédito, e o dinheiro cai direto na sua conta PagBank.

**Tempo estimado**: 5 minutos  
**Custo**: Grátis (você só paga as taxas quando receber)

---

## 📋 Pré-requisitos

- [ ] Ter uma conta no VocêAgenda
- [ ] Ter CPF ou CNPJ válido
- [ ] Ter um celular para validação

---

## 🚀 Passo a Passo

### Passo 1: Criar Conta no PagBank (se ainda não tem)

#### 1.1. Acesse o site
```
https://pagbank.vc/indica-conta-50f25790e
```

#### 1.2. Clique em "Abrir minha conta"

#### 1.3. Preencha seus dados
- Nome completo
- CPF ou CNPJ
- Email
- Celular
- Senha

#### 1.4. Valide seu celular
- Você receberá um SMS com código
- Digite o código no site

#### 1.5. Valide sua identidade
- Tire uma foto do seu documento
- Tire uma selfie
- Aguarde aprovação (geralmente em minutos)

**✅ Pronto!** Sua conta PagBank está criada.

---

### Passo 2: Gerar Token no PagBank

#### 2.1. Acesse o painel
```
https://minha.conta.pagbank.com.br
```

#### 2.2. Faça login
- Use seu email e senha

#### 2.3. Vá em Configurações
- Clique no ícone de engrenagem (⚙️) no canto superior direito
- Ou acesse o menu lateral

#### 2.4. Acesse Integrações
- No menu lateral, clique em "Integrações"
- Depois clique em "Token"

#### 2.5. Gere um novo token
- Clique no botão "Gerar novo token"
- Dê um nome para o token (ex: "VocêAgenda")
- Clique em "Gerar"

#### 2.6. Copie o token
- O token aparecerá na tela
- Clique no botão "Copiar" ou selecione e copie manualmente
- **IMPORTANTE**: Guarde este token em local seguro!

**Exemplo de token**:
```
A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7R8S9T0
```

**✅ Pronto!** Você tem seu token PagBank.

---

### Passo 3: Configurar no VocêAgenda

#### 3.1. Acesse as configurações de pagamento
```
https://voceagenda.app/app/settings/payment
```

Ou:
1. Faça login no VocêAgenda
2. Clique no menu lateral
3. Vá em "Configurações"
4. Clique em "Pagamentos"

#### 3.2. Selecione PagBank
- Você verá uma lista de métodos de pagamento
- Clique em "PagBank"

#### 3.3. Cole o token
- No campo "Token PagBank", cole o token que você copiou
- Você pode clicar no ícone do olho (👁️) para ver o token

#### 3.4. Ative os métodos de pagamento
- Marque "PIX" ✅
- Marque "Cartão de Crédito" ✅
- Marque "Pagamento no local" ✅ (se quiser aceitar dinheiro também)

#### 3.5. Configure a cobrança
- **Ativar pagamentos online**: Ligue o switch
- **Exigir pagamento para agendar**: 
  - Ligado = Cliente só agenda se pagar
  - Desligado = Cliente pode agendar sem pagar
- **O que cobrar**:
  - "Valor total do serviço" = Cliente paga tudo
  - "Apenas um sinal" = Cliente paga entrada (ex: 50%)

#### 3.6. Salve as configurações
- Clique no botão "Salvar"
- Aguarde a confirmação

**✅ Pronto!** PagBank configurado no VocêAgenda.

---

## 🎉 Testando

### Como testar se está funcionando

#### 1. Acesse sua página de agendamento
```
https://voceagenda.app/book/seu-usuario
```

#### 2. Faça um agendamento de teste
- Escolha um serviço
- Preencha os dados
- Escolha PIX ou Cartão

#### 3. Verifique o pagamento
- Para PIX: QR Code deve aparecer
- Para Cartão: Link de pagamento deve aparecer

#### 4. Confirme no PagBank
- Acesse: https://minha.conta.pagbank.com.br
- Vá em "Transações"
- Você deve ver o pagamento de teste

---

## 💰 Quanto Vou Pagar?

### Taxas do PagBank

| Método | Taxa | Quando Recebo |
|--------|------|---------------|
| PIX | 0,99% | Na hora |
| Cartão de Crédito | 3,99% + R$ 0,40 | Em 30 dias |
| Boleto | R$ 3,49 | 1 dia após compensação |

### Exemplos de Cálculo

**Serviço de R$ 100,00**:

**PIX**:
- Cliente paga: R$ 100,00
- Taxa PagBank: R$ 0,99
- Você recebe: R$ 99,01 (na hora)

**Cartão**:
- Cliente paga: R$ 100,00
- Taxa PagBank: R$ 4,39
- Você recebe: R$ 95,61 (em 30 dias)

---

## ❓ Perguntas Frequentes

### 1. Preciso pagar para usar?
Não! A conta PagBank é gratuita. Você só paga as taxas quando receber um pagamento.

### 2. O token expira?
Não, o token é permanente até você revogá-lo.

### 3. Posso usar o mesmo token em outras plataformas?
Tecnicamente sim, mas não é recomendado por segurança. Gere um token diferente para cada plataforma.

### 4. Como revogar um token?
No painel PagBank, vá em Integrações → Token → Revogar. Depois gere um novo e atualize no VocêAgenda.

### 5. Quando recebo o dinheiro?
- PIX: Imediato (cai na hora)
- Cartão: 30 dias após a venda
- Boleto: 1 dia após compensação

### 6. Posso antecipar o recebimento do cartão?
Sim! No painel PagBank você pode solicitar antecipação (com desconto).

### 7. E se o cliente não pagar?
Se você configurou "Exigir pagamento para agendar", o agendamento só é confirmado após o pagamento. Se não exigir, o cliente pode agendar sem pagar.

### 8. Posso parcelar no cartão?
Sim! O PagBank permite parcelamento em até 12x. Configure isso no painel PagBank.

### 9. Como faço reembolso?
No painel PagBank, vá em Transações → Selecione a transação → Estornar.

### 10. Preciso configurar webhook?
Não! O VocêAgenda já está configurado para receber as notificações automaticamente.

---

## 🆘 Problemas Comuns

### "Token inválido"
**Causa**: Token copiado incorretamente  
**Solução**: Copie o token novamente, sem espaços no início ou fim

### "PagBank não configurado"
**Causa**: Token não foi salvo  
**Solução**: Cole o token e clique em "Salvar"

### "QR Code não aparece"
**Causa**: Token inválido ou expirado  
**Solução**: Gere um novo token no PagBank e atualize no VocêAgenda

### "Cliente não consegue pagar"
**Causa**: Pagamentos não estão ativos  
**Solução**: Verifique se o switch "Ativar pagamentos online" está ligado

---

## 📞 Precisa de Ajuda?

### Suporte VocêAgenda
- **Email**: suporte@voceagenda.app
- **WhatsApp**: (11) 99999-9999
- **Horário**: Segunda a Sexta, 9h às 18h

### Suporte PagBank
- **Telefone**: 0800 887 0000
- **Chat**: https://minha.conta.pagbank.com.br
- **Email**: atendimento@pagbank.com.br

---

## 🎓 Vídeo Tutorial

Em breve disponibilizaremos um vídeo tutorial completo mostrando todo o processo passo a passo.

---

## ✅ Checklist Final

Antes de começar a receber pagamentos, verifique:

- [ ] Conta PagBank criada e validada
- [ ] Token gerado no PagBank
- [ ] Token colado no VocêAgenda
- [ ] Métodos de pagamento ativados (PIX, Cartão)
- [ ] Switch "Ativar pagamentos online" ligado
- [ ] Configurações salvas
- [ ] Teste realizado com sucesso

**Tudo certo?** Você está pronto para receber pagamentos online! 🎉

---

**Última atualização**: 02/03/2026  
**Versão**: 1.0.0  
**Criado por**: AB7DIGITAL
