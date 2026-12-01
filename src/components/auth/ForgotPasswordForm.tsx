import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/ui/icons';
import { Mail } from 'lucide-react';

interface ForgotPasswordFormProps {
  email: string;
  isLoading: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
  email,
  isLoading,
  onEmailChange,
  onSubmit
}) => {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="text-center space-y-1.5 sm:space-y-2">
        <h2 className="text-xl sm:text-2xl font-bold">Recuperar Senha</h2>
        <p className="text-sm sm:text-base text-muted-foreground px-2 sm:px-0">
          Digite seu email para receber um link de recuperação
        </p>
      </div>
      <form onSubmit={onSubmit} className="space-y-3 sm:space-y-4">
        <div className="grid gap-1.5 sm:gap-2">
          <Label htmlFor="email" className="text-sm sm:text-base">Email</Label>
          <div className="relative">
            <Mail className="absolute left-2.5 sm:left-3 top-2.5 sm:top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="email"
              placeholder="nome@exemplo.com"
              type="email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect="off"
              disabled={isLoading}
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="pl-8 sm:pl-10 h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>
        </div>
        <Button disabled={isLoading} className="w-full h-10 sm:h-11 text-sm sm:text-base">
          {isLoading && (
            <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
          )}
          Enviar link de recuperação
        </Button>
      </form>
    </div>
  );
};