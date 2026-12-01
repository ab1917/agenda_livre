import { useState } from 'react';
import { useProfessional } from '@/hooks/useProfessional';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Plus, Lock, Crown, ArrowRight } from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { AddProfessionalModal } from '@/components/team/AddProfessionalModal';
import { EditProfessionalModal } from '@/components/team/EditProfessionalModal';
import { DeactivateProfessionalDialog } from '@/components/team/DeactivateProfessionalDialog';
import { ProfessionalCard } from '@/components/team/ProfessionalCard';
import { Professional } from '@/types/professional';
import { useNavigate } from 'react-router-dom';

// Limites por plano
const PLAN_LIMITS: Record<string, { professionals: number; label: string }> = {
  free:       { professionals: 1,   label: 'Free' },
  start:      { professionals: 1,   label: 'Start' },
  pro:        { professionals: 10,  label: 'Pro' },
  pro_plus:   { professionals: 10,  label: 'Pro' },
  super_plus: { professionals: 100, label: 'Super Plus' },
};

export default function TeamManagementPage() {
  const { professional, teamMembers, isLoading, refetch } = useProfessional();
  const { subscription, currentPlan } = useSubscription();
  const navigate = useNavigate();

  const [selectedMember, setSelectedMember] = useState<Professional | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);

  // Determinar plano atual e limites
  const planKey = (subscription?.plan_code?.toLowerCase() || professional?.plan || 'free') as string;
  const planConfig = PLAN_LIMITS[planKey] || PLAN_LIMITS.free;
  const professionalLimit = planConfig.professionals;
  const currentCount = teamMembers.length;
  const canAddMore = currentCount < professionalLimit;
  const isStartPlan = planKey === 'start' || planKey === 'free';
  const isLimitedPlan = professionalLimit <= 1;

  const handleAddProfessional = () => {
    if (isLimitedPlan) return; // Bloqueado — botão não deve chamar isso
    setShowAddModal(true);
  };

  const handleEditProfessional = (member: Professional) => {
    setSelectedMember(member);
    setShowEditModal(true);
  };

  const handleDeactivateProfessional = (member: Professional) => {
    setSelectedMember(member);
    setShowDeactivateDialog(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">Carregando equipe...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Users className="h-7 w-7" />
            Gerenciar Equipe
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Adicione e gerencie profissionais da sua equipe
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs text-muted-foreground mb-1">Profissionais</div>
          <div className="text-2xl font-bold">
            {currentCount}
            <span className="text-muted-foreground text-lg"> / {isLimitedPlan ? '1' : professionalLimit}</span>
          </div>
        </div>
      </div>

      {/* Banner de upgrade para planos Start/Free */}
      {isLimitedPlan && (
        <Card className="mb-6 border-amber-200 bg-amber-50">
          <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="p-2 bg-amber-100 rounded-full">
                <Lock className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="font-semibold text-amber-900">Múltiplos profissionais disponível no plano Pro</p>
                <p className="text-sm text-amber-700 mt-0.5">
                  Seu plano <strong>{planConfig.label}</strong> permite apenas 1 profissional.
                  Faça upgrade para adicionar até 10 profissionais (Pro) ou 100 (Super Plus).
                </p>
              </div>
            </div>
            <Button
              size="sm"
              className="bg-amber-600 hover:bg-amber-700 text-white shrink-0"
              onClick={() => navigate('/app/plans')}
            >
              <Crown className="h-4 w-4 mr-1" />
              Ver Planos
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Botão de adicionar */}
      <div className="mb-6">
        {isLimitedPlan ? (
          <Button
            size="lg"
            variant="outline"
            className="w-full sm:w-auto border-dashed text-muted-foreground"
            onClick={() => navigate('/app/plans')}
          >
            <Lock className="h-4 w-4 mr-2 text-amber-500" />
            Adicionar Profissional
            <Badge variant="secondary" className="ml-2 text-xs">Pro</Badge>
          </Button>
        ) : (
          <>
            <Button
              onClick={handleAddProfessional}
              disabled={!canAddMore}
              size="lg"
              className="w-full sm:w-auto"
            >
              <Plus className="h-5 w-5 mr-2" />
              Adicionar Profissional
            </Button>
            {!canAddMore && (
              <p className="text-sm text-muted-foreground mt-2">
                Limite atingido ({currentCount}/{professionalLimit}).{' '}
                <button
                  className="text-primary underline"
                  onClick={() => navigate('/app/plans')}
                >
                  Faça upgrade para Super Plus
                </button>{' '}
                para adicionar mais.
              </p>
            )}
          </>
        )}
      </div>

      {/* Lista de membros */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {teamMembers.map((member) => (
          <ProfessionalCard
            key={member.id}
            member={member}
            onEdit={handleEditProfessional}
            onDeactivate={handleDeactivateProfessional}
          />
        ))}

        {/* Card de preview bloqueado para planos limitados */}
        {isLimitedPlan && (
          <div
            className="group relative overflow-hidden rounded-3xl bg-white dark:bg-gray-800 p-6 w-full shadow-[12px_12px_24px_rgba(0,0,0,0.08),-12px_-12px_24px_rgba(255,255,255,0.9)] dark:shadow-[12px_12px_24px_rgba(0,0,0,0.2),-12px_-12px_24px_rgba(255,255,255,0.05)] cursor-pointer hover:scale-[1.02] hover:-translate-y-1 transition-all duration-500 border-2 border-dashed border-gray-200 dark:border-gray-600"
            onClick={() => navigate('/app/plans')}
          >
            <div className="flex flex-col items-center justify-center min-h-[220px] text-center gap-3">
              <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-full shadow-[inset_4px_4px_8px_rgba(0,0,0,0.08),inset_-4px_-4px_8px_rgba(255,255,255,0.9)] group-hover:scale-110 transition-transform duration-300">
                <Lock className="h-7 w-7 text-gray-400 dark:text-gray-500" />
              </div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Adicionar profissional</p>
              <Badge variant="outline" className="text-xs">Plano Pro</Badge>
            </div>
          </div>
        )}
      </div>

      {/* Empty state (sem nenhum membro) */}
      {teamMembers.length === 0 && (
        <div className="rounded-3xl bg-white dark:bg-gray-800 p-12 text-center shadow-[12px_12px_24px_rgba(0,0,0,0.08),-12px_-12px_24px_rgba(255,255,255,0.9)] dark:shadow-[12px_12px_24px_rgba(0,0,0,0.2),-12px_-12px_24px_rgba(255,255,255,0.05)]">
          <div className="p-5 bg-gray-100 dark:bg-gray-700 rounded-full w-fit mx-auto mb-4 shadow-[inset_4px_4px_8px_rgba(0,0,0,0.08),inset_-4px_-4px_8px_rgba(255,255,255,0.9)]">
            <Users className="h-12 w-12 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Nenhum profissional encontrado</h3>
          <p className="text-muted-foreground mb-6">Comece adicionando profissionais à sua equipe</p>
          {!isLimitedPlan && (
            <Button onClick={handleAddProfessional}>
              <Plus className="h-5 w-5 mr-2" />
              Adicionar Primeiro Profissional
            </Button>
          )}
        </div>
      )}

      {/* Modals */}
      <AddProfessionalModal
        open={showAddModal}
        onOpenChange={setShowAddModal}
        adminUserId={professional?.user_id || ''}
        onSuccess={refetch}
      />

      <EditProfessionalModal
        open={showEditModal}
        onOpenChange={setShowEditModal}
        professional={selectedMember}
        onSuccess={refetch}
      />

      <DeactivateProfessionalDialog
        open={showDeactivateDialog}
        onOpenChange={setShowDeactivateDialog}
        professional={selectedMember}
        onSuccess={refetch}
      />
    </div>
  );
}
