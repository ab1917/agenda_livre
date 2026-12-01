
import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { directLogin } from '@/integrations/supabase/directClient';
import { LoginForm } from './LoginForm';
import { SignUpForm } from './SignUpForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { PasswordResetForm } from './PasswordResetForm';
import { useToast } from '@/hooks/use-toast';
import { redirectToDashboard } from '@/utils/authRedirect';

export interface AuthFormProps {
  isSignUp?: boolean;
  isForgotPassword?: boolean;
  isPasswordReset?: boolean;
}

export const AuthForm: React.FC<AuthFormProps> = ({
  isSignUp = false,
  isForgotPassword = false,
  isPasswordReset = false
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Handlers para login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // Tentar login normal primeiro (normalizar email para lowercase)
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      
      // Se o login normal falhar, tentar com o cliente direto
      if (error) {
        console.log('⚠️ Login normal falhou, tentando com cliente direto:', error.message);
        
        // Tentar login direto
        const directResult = await directLogin(email.trim().toLowerCase(), password);
        
        if (directResult.error) {
          throw directResult.error;
        }
        
        // Se chegou aqui, o login direto foi bem-sucedido
        console.log('✅ Login direto bem-sucedido!');
        toast({
          title: "Login realizado com sucesso!",
          description: "Bem-vindo de volta! (via login alternativo)",
        });
        
        // Usar o mesmo utilitário de redirecionamento para o método alternativo
        console.log('✅ Login alternativo bem-sucedido, chamando redirectToDashboard...');
        setTimeout(() => {
          redirectToDashboard();
        }, 1000);
        
        return;
      }
      
      toast({
        title: "Login realizado com sucesso!",
        description: "Bem-vindo de volta!",
      });
      
      // Usar o utilitário de redirecionamento para garantir que funcione
      console.log('✅ Login padrão bem-sucedido, chamando redirectToDashboard...');
      setTimeout(() => {
        redirectToDashboard();
      }, 1000);
    } catch (error: any) {
      console.error('❌ Todos os métodos de login falharam:', error);
      toast({
        variant: "destructive",
        title: "Erro no login",
        description: error.message || "Falha na autenticação. Tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers para cadastro
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          }
        }
      });
      
      if (error) throw error;
      
      toast({
        title: "Conta criada com sucesso!",
        description: "Verifique seu email para confirmar a conta.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro no cadastro",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers para recuperação de senha
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      
      if (error) throw error;
      
      toast({
        title: "Email enviado!",
        description: "Verifique sua caixa de entrada para o link de recuperação.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro ao enviar email",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers para redefinição de senha
  const handlePasswordUpdate = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "As senhas não coincidem.",
      });
      return;
    }
    
    if (newPassword.length < 6) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "A senha deve ter pelo menos 6 caracteres.",
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (error) throw error;
      
      toast({
        title: "Senha atualizada!",
        description: "Sua senha foi atualizada com sucesso.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar senha",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Renderização condicional baseada no estado
  if (isPasswordReset) {
    return (
      <PasswordResetForm
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        isLoading={isLoading}
        onNewPasswordChange={setNewPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onSubmit={handlePasswordUpdate}
      />
    );
  }

  if (isForgotPassword) {
    return (
      <ForgotPasswordForm
        email={email}
        isLoading={isLoading}
        onEmailChange={setEmail}
        onSubmit={handleForgotPassword}
      />
    );
  }

  if (isSignUp) {
    return (
      <SignUpForm
        email={email}
        password={password}
        name={name}
        showPassword={showPassword}
        isLoading={isLoading}
        onEmailChange={setEmail}
        onPasswordChange={setPassword}
        onNameChange={setName}
        onTogglePassword={() => setShowPassword(!showPassword)}
        onSubmit={handleSignUp}
      />
    );
  }

  return (
    <LoginForm
      email={email}
      password={password}
      showPassword={showPassword}
      isLoading={isLoading}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onTogglePassword={() => setShowPassword(!showPassword)}
      onSubmit={handleLogin}
      setIsLoading={setIsLoading}  // ✅ Esta linha já está presente
    />
  );
};