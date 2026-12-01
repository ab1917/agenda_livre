import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Edit2, Trash2, Percent, DollarSign, Calendar, Clock, Users, Tag } from 'lucide-react';
import { useProfessional } from '@/hooks/useProfessional';
import { useCoupons } from '@/hooks/useCoupons';
import { ServiceCoupon, CreateCouponData, DAYS_OF_WEEK, PAYMENT_METHODS, DISCOUNT_TYPES } from '@/types/coupon';
import { toast } from '@/hooks/use-toast';
import ResponsiveContainer from './ui/responsive-container';
import AdaptiveHeader from './ui/adaptive-header';
import { MobileButton, MobileInput, MobileFormGroup } from './ui/mobile-form';
import '../styles/mobile-responsive.css';

const CouponManagement = () => {
  const { professional, services } = useProfessional();
  const { coupons, createCoupon, updateCoupon, deleteCoupon, isLoading } = useCoupons(professional?.id);
  const [isCreating, setIsCreating] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<ServiceCoupon | null>(null);
  const [formData, setFormData] = useState<CreateCouponData>({
    service_id: '',
    code: '',
    discount_type: 'percentage',
    discount_value: 0,
    min_amount: undefined,
    max_discount: undefined,
    valid_days: undefined,
    payment_method: 'both',
    usage_limit: undefined,
    expires_at: undefined
  });

  const resetForm = () => {
    setFormData({
      service_id: '',
      code: '',
      discount_type: 'percentage',
      discount_value: 0,
      min_amount: undefined,
      max_discount: undefined,
      valid_days: undefined,
      payment_method: 'both',
      usage_limit: undefined,
      expires_at: undefined
    });
    setIsCreating(false);
    setEditingCoupon(null);
  };

  const handleEdit = (coupon: ServiceCoupon) => {
    setFormData({
      service_id: coupon.service_id,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      min_amount: coupon.min_amount || undefined,
      max_discount: coupon.max_discount || undefined,
      valid_days: coupon.valid_days || undefined,
      payment_method: coupon.payment_method,
      usage_limit: coupon.usage_limit || undefined,
      expires_at: coupon.expires_at ? coupon.expires_at.split('T')[0] : undefined
    });
    setEditingCoupon(coupon);
    setIsCreating(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.service_id || !formData.code || formData.discount_value <= 0) {
      toast({
        title: 'Dados incompletos',
        description: 'Por favor, preencha todos os campos obrigatórios.',
        variant: 'destructive'
      });
      return;
    }

    try {
      const couponData = {
        ...formData,
        expires_at: formData.expires_at ? `${formData.expires_at}T23:59:59.999Z` : undefined
      };

      if (editingCoupon) {
        await updateCoupon(editingCoupon.id, couponData);
      } else {
        await createCoupon(couponData);
      }
      resetForm();
    } catch (error) {
      console.error('Erro ao salvar cupom:', error);
    }
  };

  const handleDelete = async (couponId: string) => {
    if (confirm('Tem certeza que deseja excluir este cupom?')) {
      await deleteCoupon(couponId);
    }
  };

  const handleDayToggle = (day: number, checked: boolean) => {
    const currentDays = formData.valid_days || [];
    if (checked) {
      setFormData(prev => ({
        ...prev,
        valid_days: [...currentDays, day].sort()
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        valid_days: currentDays.filter(d => d !== day)
      }));
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const formatDiscount = (coupon: ServiceCoupon) => {
    if (coupon.discount_type === 'percentage') {
      return `${coupon.discount_value}%`;
    }
    return formatPrice(coupon.discount_value);
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service?.name || 'Serviço não encontrado';
  };

  const formatValidDays = (validDays?: number[]) => {
    if (!validDays || validDays.length === 0) return 'Todos os dias';
    if (validDays.length === 7) return 'Todos os dias';
    return validDays.map(day => DAYS_OF_WEEK[day as keyof typeof DAYS_OF_WEEK]).join(', ');
  };

  return (
    <ResponsiveContainer maxWidth="xl" padding="md">
      <div className="mobile-space-y">
        {/* Header Responsivo */}
        <AdaptiveHeader
          title="Cupons de Desconto"
          subtitle="Gerencie cupons de desconto para seus serviços"
          icon={Tag}
          actions={
            <MobileButton
              onClick={() => setIsCreating(true)}
              disabled={services.length === 0}
              variant="success"
              size="md"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Cupom</span>
            </MobileButton>
          }
        />

      {services.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <DollarSign className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum serviço cadastrado
            </h3>
            <p className="text-gray-600">
              Você precisa ter pelo menos um serviço cadastrado para criar cupons de desconto.
            </p>
          </CardContent>
        </Card>
      )}

      {isCreating && services.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingCoupon ? 'Editar Cupom' : 'Novo Cupom de Desconto'}
            </CardTitle>
            <CardDescription>
              {editingCoupon ? 'Atualize as informações do cupom' : 'Crie um novo cupom de desconto para seus serviços'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="service">Serviço *</Label>
                  <Select
                    value={formData.service_id}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, service_id: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um serviço" />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((service) => (
                        <SelectItem key={service.id} value={service.id}>
                          {service.name} - {formatPrice(service.price)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="code">Código do Cupom *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    placeholder="Ex: DESCONTO10, SEGUNDA20"
                    maxLength={50}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="discountType">Tipo de Desconto *</Label>
                  <Select
                    value={formData.discount_type}
                    onValueChange={(value: 'percentage' | 'fixed') => setFormData(prev => ({ ...prev, discount_type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">
                        <div className="flex items-center">
                          <Percent className="w-4 h-4 mr-2" />
                          {DISCOUNT_TYPES.percentage}
                        </div>
                      </SelectItem>
                      <SelectItem value="fixed">
                        <div className="flex items-center">
                          <DollarSign className="w-4 h-4 mr-2" />
                          {DISCOUNT_TYPES.fixed}
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discountValue">
                    {formData.discount_type === 'percentage' ? 'Percentual (%)' : 'Valor (R$)'} *
                  </Label>
                  <Input
                    id="discountValue"
                    type="number"
                    value={formData.discount_value}
                    onChange={(e) => setFormData(prev => ({ ...prev, discount_value: parseFloat(e.target.value) || 0 }))}
                    placeholder={formData.discount_type === 'percentage' ? '10' : '20.00'}
                    min="0"
                    max={formData.discount_type === 'percentage' ? '100' : undefined}
                    step={formData.discount_type === 'percentage' ? '1' : '0.01'}
                    required
                  />
                </div>

                {formData.discount_type === 'percentage' && (
                  <div className="space-y-2">
                    <Label htmlFor="maxDiscount">Desconto Máximo (R$)</Label>
                    <Input
                      id="maxDiscount"
                      type="number"
                      value={formData.max_discount || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, max_discount: parseFloat(e.target.value) || undefined }))}
                      placeholder="50.00"
                      min="0"
                      step="0.01"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minAmount">Valor Mínimo (R$)</Label>
                  <Input
                    id="minAmount"
                    type="number"
                    value={formData.min_amount || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, min_amount: parseFloat(e.target.value) || undefined }))}
                    placeholder="100.00"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="usageLimit">Limite de Uso</Label>
                  <Input
                    id="usageLimit"
                    type="number"
                    value={formData.usage_limit || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, usage_limit: parseInt(e.target.value) || undefined }))}
                    placeholder="100"
                    min="1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentMethod">Método de Pagamento</Label>
                  <Select
                    value={formData.payment_method}
                    onValueChange={(value: 'cash' | 'online' | 'both') => setFormData(prev => ({ ...prev, payment_method: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PAYMENT_METHODS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expiresAt">Data de Expiração</Label>
                  <Input
                    id="expiresAt"
                    type="date"
                    value={formData.expires_at || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, expires_at: e.target.value || undefined }))}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label>Dias da Semana Válidos</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {Object.entries(DAYS_OF_WEEK).map(([day, label]) => (
                    <div key={day} className="flex items-center space-x-2">
                      <Checkbox
                        id={`day-${day}`}
                        checked={formData.valid_days?.includes(parseInt(day)) || false}
                        onCheckedChange={(checked) => handleDayToggle(parseInt(day), checked as boolean)}
                      />
                      <Label htmlFor={`day-${day}`} className="text-sm">
                        {label}
                      </Label>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-gray-500">
                  Deixe em branco para permitir todos os dias da semana
                </p>
              </div>

              <div className="flex space-x-2">
                <Button type="submit" className="bg-green-600 hover:bg-green-700" disabled={isLoading}>
                  {editingCoupon ? 'Atualizar' : 'Criar'} Cupom
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coupons.map((coupon) => (
          <Card key={coupon.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <CardTitle className="text-lg font-bold">{coupon.code}</CardTitle>
                  <p className="text-sm text-gray-600">{getServiceName(coupon.service_id)}</p>
                </div>
                <div className="flex space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(coupon)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(coupon.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-green-600">
                  {formatDiscount(coupon)}
                </span>
                <Badge variant={coupon.is_active ? 'default' : 'secondary'}>
                  {coupon.is_active ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center text-gray-600">
                  <Calendar className="w-4 h-4 mr-2" />
                  <span>{formatValidDays(coupon.valid_days)}</span>
                </div>
                
                <div className="flex items-center text-gray-600">
                  <DollarSign className="w-4 h-4 mr-2" />
                  <span>{PAYMENT_METHODS[coupon.payment_method]}</span>
                </div>

                {coupon.usage_limit && (
                  <div className="flex items-center text-gray-600">
                    <Users className="w-4 h-4 mr-2" />
                    <span>{coupon.usage_count}/{coupon.usage_limit} usos</span>
                  </div>
                )}

                {coupon.expires_at && (
                  <div className="flex items-center text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    <span>Expira em {new Date(coupon.expires_at).toLocaleDateString('pt-BR')}</span>
                  </div>
                )}
              </div>

              {coupon.min_amount && (
                <p className="text-xs text-gray-500">
                  Valor mínimo: {formatPrice(coupon.min_amount)}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {coupons.length === 0 && !isCreating && services.length > 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Percent className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum cupom cadastrado
            </h3>
            <p className="text-gray-600 mb-4">
              Comece criando seu primeiro cupom de desconto para atrair mais clientes
            </p>
            <Button 
              onClick={() => setIsCreating(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Criar Primeiro Cupom
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
    </ResponsiveContainer>
  );
};

export default CouponManagement;