import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/ui/icons';
import { Lock } from 'lucide-react';

interface PasswordResetFormProps {
  newPassword: string;
  confirmPassword: string;
  isLoading: boolean;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: () => void;
}

export const PasswordResetForm: React.FC<PasswordResetFormProps> = ({
  newPassword,
  confirmPassword,
  isLoading,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onSubmit
}) => {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="text-center space-y-1.5 sm:space-y-2">
        <h2 className="text-xl sm:text-2xl font-bold">Redefinir Senha</h2>
        <p className="text-sm sm:text-base text-muted-foreground px-2 sm:px-0">
          Digite sua nova senha abaixo.
        </p>
      </div>
      <div className="space-y-3 sm:space-y-4">
        <div className="grid gap-1.5 sm:gap-2">
          <Label htmlFor="newPassword" className="text-sm sm:text-base">Nova Senha</Label>
          <div className="relative">
            <Lock className="absolute left-2.5 sm:left-3 top-2.5 sm:top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="newPassword"
              type="password"
              autoCapitalize="none"
              autoComplete="new-password"
              autoCorrect="off"
              disabled={isLoading}
              value={newPassword}
              onChange={(e) => onNewPasswordChange(e.target.value)}
              className="pl-8 sm:pl-10 h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>
        </div>
        <div className="grid gap-1.5 sm:gap-2">
          <Label htmlFor="confirmPassword" className="text-sm sm:text-base">Confirmar Senha</Label>
          <div className="relative">
            <Lock className="absolute left-2.5 sm:left-3 top-2.5 sm:top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="confirmPassword"
              type="password"
              autoCapitalize="none"
              autoComplete="new-password"
              autoCorrect="off"
              disabled={isLoading}
              value={confirmPassword}
              onChange={(e) => onConfirmPasswordChange(e.target.value)}
              className="pl-8 sm:pl-10 h-10 sm:h-11 text-sm sm:text-base"
            />
          </div>
        </div>
        <Button disabled={isLoading} onClick={onSubmit} className="w-full h-10 sm:h-11 text-sm sm:text-base">
          {isLoading && (
            <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
          )}
          Atualizar Senha
        </Button>
      </div>
    </div>
  );
};