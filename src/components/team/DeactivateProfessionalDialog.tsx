import { useState, useEffect } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, AlertTriangle, Trash2 } from 'lucide-react';
import { Professional } from '@/types/professional';

interface DeactivateProfessionalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  professional: Professional | null;
  onSuccess: () => void;
}

export function DeactivateProfessionalDialog({
  open,
  onOpenChange,
  professional,
  onSuccess
}: DeactivateProfessionalDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);

  // Carregar avisos quando o dialog abrir
  useEffect(() => {
    if (open && professional) {
      checkWarnings();
    } else {
      setWarnings([]);
    }
  }, [open, professional?.id]);

  const checkWarnings = async () => {
    if (!professional) return;
    const warningList: string[] = [];

    try {
      // Verificar agendamentos futuros
      const { data: futureAppointments } = await supabase
        .from('appointments')
        .select('id')
        .eq('professional_id', professional.id)
        .gte('appointment_date', new Date().toISOString().split('T')[0])
        .in('status', ['pending', 'confirmed'])
        .limit(1);

      if (futureAppointments && futureAppointments.length > 0) {
        warningList.push('Este profissional possui agendamentos futuros pendentes');
      }

      // Verificar serviços vinculados
      const { data: serviceLinks } = await supabase
        .from('service_professionals')
        .select('service_id')
        .eq('professional_id', professional.id);

      if (serviceLinks && serviceLinks.length > 0) {
        warningList.push(`Vinculado a ${serviceLinks.length} serviço(s) — os vínculos serão mantidos`);
      }

      setWarnings(warningList);
    } catch (error) {
      console.error('Erro ao verificar avisos:', error);
    }
  };

  const handleDeactivate = async () => {
    if (!professional) return;
    setIsLoading(true);

    try {
      const { error } = await supabase
        .from('professionals')
        .update({ is_active: false })
        .eq('id', professional.id);

      if (error) throw error;

      toast({
        title: 'Profissional desativado',
        description: `${professional.display_name || professional.name} foi removido da equipe`
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Erro ao desativar profissional:', error);
      toast({
        title: 'Erro',
        description: error.message || 'Não foi possível desativar o profissional',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!professional) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Desativar Profissional
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                Tem certeza que deseja desativar{' '}
                <strong className="text-foreground">{professional.display_name || professional.name}</strong>?
              </p>

              {warnings.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                  <p className="font-semibold text-yellow-800 mb-1 text-xs uppercase tracking-wide">Atenção</p>
                  <ul className="list-disc list-inside space-y-1 text-yellow-700">
                    {warnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              )}

              <p>
                O profissional não aparecerá mais na página de agendamento.
                Você pode reativá-lo a qualquer momento.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDeactivate}
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="mr-2 h-4 w-4" />
            )}
            Desativar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
