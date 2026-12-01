import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit2, Trash2, Clock, Briefcase, ImagePlus, Link, X, Loader2 } from 'lucide-react';
import { useProfessional } from '@/hooks/useProfessional';
import { useAuth } from '@/contexts/AuthContext';
import { Service } from '@/types/professional';
import { supabase } from '@/integrations/supabase/client';
import { compressImage } from '@/utils/imageCompressor';
import { toast } from '@/hooks/use-toast';
import ResponsiveContainer from './ui/responsive-container';
import AdaptiveHeader from './ui/adaptive-header';
import { MobileButton, MobileInput, MobileTextarea, MobileFormGroup } from './ui/mobile-form';
import '../styles/mobile-responsive.css';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const ServiceManagement = () => {
  const { professional, services, createService, updateService, deleteService } = useProfessional();
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: 60,
    price: 0,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setFormData({ name: '', description: '', duration: 60, price: 0 });
    setImageFile(null);
    setImagePreview(null);
    setImageUrlInput('');
    setImageMode('upload');
    setIsCreating(false);
    setEditingService(null);
  };

  const handleEdit = (service: Service) => {
    setFormData({
      name: service.name,
      description: service.description || '',
      duration: service.duration,
      price: service.price,
    });
    setImagePreview(service.image_url || null);
    setImageFile(null);
    // Se a imagem existente não é do nosso storage, assume que é URL externa
    const isStorageUrl = service.image_url?.includes('service-images');
    setImageMode(isStorageUrl || !service.image_url ? 'upload' : 'url');
    setImageUrlInput(!isStorageUrl && service.image_url ? service.image_url : '');
    setEditingService(service);
    setIsCreating(true);
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast({ title: 'Arquivo muito grande', description: 'Máximo permitido: 5MB', variant: 'destructive' });
      return;
    }

    try {
      const compressed = await compressImage(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.82 });
      setImageFile(compressed);
      // Usar FileReader (data: URL) em vez de blob: URL para evitar bloqueio de CSP
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(compressed);
      setImageUrlInput('');
    } catch (err: any) {
      toast({ title: 'Erro ao processar imagem', description: err.message, variant: 'destructive' });
    }
  };

  const handleUrlChange = (url: string) => {
    setImageUrlInput(url);
    setImagePreview(url || null);
    setImageFile(null); // limpa arquivo se havia um
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageUrlInput('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadImage = async (serviceId: string): Promise<string | null> => {
    if (!imageFile || !user) return null;

    setUploadingImage(true);
    try {
      const ext = 'jpg';
      // Usar user.id (auth.uid) como pasta — necessário para a política RLS do storage
      const path = `${user.id}/${serviceId}.${ext}`;

      const { error } = await supabase.storage
        .from('service-images')
        .upload(path, imageFile, { upsert: true, contentType: 'image/jpeg' });

      if (error) {
        console.error('Storage upload error:', JSON.stringify(error));
        throw error;
      }

      const { data } = supabase.storage.from('service-images').getPublicUrl(path);
      return `${data.publicUrl}?t=${Date.now()}`;
    } catch (err: any) {
      toast({ title: 'Erro ao enviar imagem', description: err.message, variant: 'destructive' });
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Determina a URL final da imagem
      const resolveImageUrl = async (serviceId: string, existingUrl?: string): Promise<string | undefined> => {
        // Prioridade 1: arquivo selecionado para upload
        if (imageFile) return (await uploadImage(serviceId)) ?? existingUrl;
        // Prioridade 2: URL externa digitada
        if (imageMode === 'url' && imageUrlInput.trim()) return imageUrlInput.trim();
        // Prioridade 3: imagem foi removida (preview limpo no modo upload)
        if (imageMode === 'upload' && !imagePreview) return undefined;
        // Prioridade 4: manter existente
        return existingUrl;
      };

      if (editingService) {
        const imageUrl = await resolveImageUrl(editingService.id, editingService.image_url);
        await updateService(editingService.id, { ...formData, image_url: imageUrl });
      } else {
        const newService = await createService(formData);
        if (newService) {
          // Para URL externa, salvar diretamente sem upload
          if (imageMode === 'url' && imageUrlInput.trim()) {
            await updateService(newService.id, { image_url: imageUrlInput.trim() });
          } else if (imageFile) {
            const imageUrl = await uploadImage(newService.id);
            if (imageUrl) await updateService(newService.id, { image_url: imageUrl });
          }
        }
      }
      resetForm();
    } catch (error) {
      console.error('Erro ao salvar serviço:', error);
    }
  };

  const handleDelete = async (serviceId: string) => {
    if (confirm('Tem certeza que deseja excluir este serviço?')) {
      try {
        await deleteService(serviceId);
      } catch (error) {
        console.error('Erro ao excluir serviço:', error);
      }
    }
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price);

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0 && m > 0) return `${h}h ${m}min`;
    if (h > 0) return `${h}h`;
    return `${m}min`;
  };

  return (
    <ResponsiveContainer maxWidth="xl" padding="md">
      <div className="mobile-space-y">
        <AdaptiveHeader
          title="Meus Serviços"
          subtitle="Gerencie os serviços que você oferece"
          icon={Briefcase}
          actions={
            <MobileButton onClick={() => setIsCreating(true)} variant="success" size="md">
              <Plus className="w-4 h-4" />
              <span>Novo Serviço</span>
            </MobileButton>
          }
        />

        {isCreating && (
          <div className="mobile-card">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingService ? 'Editar Serviço' : 'Novo Serviço'}
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                {editingService ? 'Atualize as informações do serviço' : 'Crie um novo serviço para oferecer aos seus clientes'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mobile-space-y">
              {/* Upload de imagem */}
              <MobileFormGroup label="Imagem do Serviço">
                {/* Abas: Upload / URL */}
                <div className="flex gap-1 mb-3 bg-gray-100 rounded-lg p-1 w-fit">
                  <button
                    type="button"
                    onClick={() => setImageMode('upload')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      imageMode === 'upload' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageMode('url')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      imageMode === 'url' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Link className="w-3.5 h-3.5" />
                    Link
                  </button>
                </div>

                <div className="flex items-start gap-4">
                  {/* Preview */}
                  {imagePreview ? (
                    <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" onError={() => setImagePreview(null)} />
                      <button type="button" onClick={clearImage} className="absolute top-1 right-1 bg-white rounded-full p-0.5 shadow">
                        <X className="w-3 h-3 text-gray-600" />
                      </button>
                    </div>
                  ) : (
                    imageMode === 'upload' && (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors flex-shrink-0"
                      >
                        <ImagePlus className="w-6 h-6 text-gray-400" />
                        <span className="text-xs text-gray-400 mt-1">Adicionar</span>
                      </div>
                    )
                  )}

                  {/* Controles por modo */}
                  <div className="flex-1 min-w-0">
                    {imageMode === 'upload' ? (
                      <div className="text-xs text-gray-500">
                        <p>Formatos: JPG, PNG, WebP</p>
                        <p>Tamanho máximo: 5MB</p>
                        <p className="text-green-600 mt-1">Comprimida automaticamente</p>
                        {!imagePreview && (
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-2 text-green-600 underline text-xs">
                            Selecionar arquivo
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <MobileInput
                          type="url"
                          value={imageUrlInput}
                          onChange={(e) => handleUrlChange(e.target.value)}
                          placeholder="https://exemplo.com/imagem.jpg"
                        />
                        <p className="text-xs text-gray-400">Cole o link direto de uma imagem</p>
                      </div>
                    )}
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={handleImageSelect}
                />
              </MobileFormGroup>

              <MobileFormGroup label="Nome do Serviço" required>
                <MobileInput
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Consultoria, Atendimento, Análise..."
                />
              </MobileFormGroup>

              <MobileFormGroup label="Descrição">
                <MobileTextarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descreva detalhadamente o que está incluído neste serviço..."
                  rows={3}
                />
              </MobileFormGroup>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <MobileFormGroup label="Duração (minutos)" required>
                  <MobileInput
                    type="number"
                    value={formData.duration.toString()}
                    onChange={(e) => setFormData(prev => ({ ...prev, duration: parseInt(e.target.value) || 0 }))}
                    placeholder="60"
                  />
                </MobileFormGroup>

                <MobileFormGroup label="Preço (R$)" required>
                  <MobileInput
                    type="number"
                    value={formData.price.toString()}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                    placeholder="100.00"
                  />
                </MobileFormGroup>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <MobileButton type="submit" variant="success" className="flex-1" disabled={uploadingImage}>
                  {uploadingImage ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Enviando imagem...</>
                  ) : (
                    <>{editingService ? 'Atualizar' : 'Criar'} Serviço</>
                  )}
                </MobileButton>
                <MobileButton type="button" variant="secondary" onClick={resetForm} className="flex-1">
                  Cancelar
                </MobileButton>
              </div>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => (
            <Card key={service.id} className="hover:shadow-md transition-shadow overflow-hidden">
              {service.image_url && (
                <div className="w-full" style={{ aspectRatio: '16/9' }}>
                  <img
                    src={service.image_url}
                    alt={service.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{service.name}</CardTitle>
                  <div className="flex space-x-1">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(service)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(service.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {service.description && (
                  <p className="text-sm text-gray-600 mb-3">{service.description}</p>
                )}
                <div className="flex justify-between items-center">
                  <Badge variant="outline" className="text-xs">
                    <Clock className="w-3 h-3 mr-1" />
                    {formatDuration(service.duration)}
                  </Badge>
                  <p className="text-lg font-bold text-green-600">{formatPrice(service.price)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {services.length === 0 && !isCreating && (
          <Card>
            <CardContent className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                <Plus className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum serviço cadastrado</h3>
              <p className="text-gray-600 mb-4">Comece criando seu primeiro serviço para receber agendamentos</p>
              <Button onClick={() => setIsCreating(true)} className="bg-green-600 hover:bg-green-700">
                <Plus className="w-4 h-4 mr-2" />
                Criar Primeiro Serviço
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </ResponsiveContainer>
  );
};

export default ServiceManagement;
