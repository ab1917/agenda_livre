import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Camera, X } from 'lucide-react';
import { compressImage } from '@/utils/imageCompressor';

// Máscara BR: (11) 99999-9999 ou (11) 9999-9999
function applyPhoneMask(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

interface AddProfessionalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adminUserId: string;
  onSuccess: () => void;
}

export function AddProfessionalModal({
  open,
  onOpenChange,
  adminUserId,
  onSuccess
}: AddProfessionalModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: '',
    display_name: '',
    phone: '',
    bio: ''
  });

  // Resetar form ao abrir
  useEffect(() => {
    if (open) {
      setFormData({ name: '', display_name: '', phone: '', bio: '' });
      setAvatarFile(null);
      setAvatarPreview(null);
    }
  }, [open]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, { maxWidth: 400, maxHeight: 400, quality: 0.85 });
      setAvatarFile(compressed);
      const reader = new FileReader();
      reader.onload = (ev) => setAvatarPreview(ev.target?.result as string);
      reader.readAsDataURL(compressed);
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message || 'Não foi possível processar a imagem', variant: 'destructive' });
    }
  };

  const uploadAvatar = async (file: File): Promise<string | null> => {
    const ext = 'jpg';
    const path = `avatars/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('professional-avatars').upload(path, file, { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from('professional-avatars').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast({ title: 'Erro', description: 'Nome é obrigatório', variant: 'destructive' });
      return;
    }

    setIsLoading(true);

    try {
      // Gerar slug único baseado no nome
      const baseSlug = formData.name.trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const uniqueSlug = `${baseSlug}-${Date.now()}`;

      let avatarUrl: string | null = null;
      if (avatarFile) avatarUrl = await uploadAvatar(avatarFile);

      const { error } = await supabase
        .from('professionals')
        .insert([{
          name: formData.name.trim(),
          display_name: formData.display_name.trim() || formData.name.trim(),
          phone: formData.phone.trim() || null,
          bio: formData.bio.trim() || null,
          avatar_url: avatarUrl,
          role: 'staff',
          owner_user_id: adminUserId,
          user_id: adminUserId,
          is_active: true,
          slug: uniqueSlug,
          plan: 'free',
          monthly_bookings_count: 0,
          rating: 0,
          review_count: 0,
          is_profile_complete: false
        }]);

      if (error) throw error;

      toast({ title: 'Sucesso!', description: 'Profissional adicionado à equipe' });

      setFormData({ name: '', display_name: '', phone: '', bio: '' });
      setAvatarFile(null);
      setAvatarPreview(null);
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Erro ao adicionar profissional:', error);
      toast({
        title: 'Erro',
        description: error.message || 'Não foi possível adicionar o profissional',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar Profissional</DialogTitle>
          <DialogDescription>Adicione um novo membro à sua equipe</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Avatar upload */}
          <div className="flex flex-col items-center gap-3">
            <div
              className="relative w-24 h-24 rounded-full overflow-hidden bg-muted border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors group"
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
                  <Camera className="w-6 h-6 mb-1" />
                  <span className="text-xs">Foto</span>
                </div>
              )}
              {avatarPreview && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setAvatarFile(null); setAvatarPreview(null); }}
                  className="absolute top-0.5 right-0.5 bg-black/60 rounded-full p-0.5 text-white hover:bg-black/80"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            <p className="text-xs text-muted-foreground">Clique para adicionar foto (opcional)</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Nome Completo *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ex: João Silva"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="display_name">Nome de Exibição</Label>
            <Input
              id="display_name"
              value={formData.display_name}
              onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
              placeholder="Nome mostrado aos clientes (opcional)"
            />
            <p className="text-xs text-muted-foreground">Se não preenchido, será usado o nome completo</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Telefone</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: applyPhoneMask(e.target.value) })}
              placeholder="(11) 99999-9999"
              inputMode="numeric"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Biografia</Label>
            <Textarea
              id="bio"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Breve descrição sobre o profissional..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Adicionar Profissional
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
