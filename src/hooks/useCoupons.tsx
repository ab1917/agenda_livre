import { useState, useEffect } from 'react';
import { supabasePublic } from '@/integrations/supabase/publicClient';
import { supabase } from '@/integrations/supabase/client';
import { ServiceCoupon, CreateCouponData, CouponValidationResult, CouponApplicationResult } from '@/types/coupon';
import { toast } from '@/hooks/use-toast';

export const useCoupons = (professionalId?: string) => {
  const [coupons, setCoupons] = useState<ServiceCoupon[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Buscar cupons do profissional
  const fetchCoupons = async () => {
    if (!professionalId) return;
    
    try {
      setIsLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('service_coupons')
        .select(`
          *,
          services:service_id (
            name,
            price
          )
        `)
        .eq('professional_id', professionalId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setCoupons(data || []);
    } catch (err: any) {
      console.error('Erro ao buscar cupons:', err);
      setError(err.message);
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os cupons.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Criar novo cupom
  const createCoupon = async (couponData: CreateCouponData): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);

      const { error } = await supabase
        .from('service_coupons')
        .insert({
          ...couponData,
          professional_id: professionalId!
        });

      if (error) throw error;

      toast({
        title: 'Sucesso',
        description: 'Cupom criado com sucesso!'
      });

      await fetchCoupons();
      return true;
    } catch (err: any) {
      console.error('Erro ao criar cupom:', err);
      setError(err.message);
      
      let errorMessage = 'Não foi possível criar o cupom.';
      if (err.code === '23505') {
        errorMessage = 'Já existe um cupom com este código para este serviço.';
      }
      
      toast({
        title: 'Erro',
        description: errorMessage,
        variant: 'destructive'
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Atualizar cupom
  const updateCoupon = async (couponId: string, updates: Partial<ServiceCoupon>): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);

      const { error } = await supabase
        .from('service_coupons')
        .update(updates)
        .eq('id', couponId);

      if (error) throw error;

      toast({
        title: 'Sucesso',
        description: 'Cupom atualizado com sucesso!'
      });

      await fetchCoupons();
      return true;
    } catch (err: any) {
      console.error('Erro ao atualizar cupom:', err);
      setError(err.message);
      toast({
        title: 'Erro',
        description: 'Não foi possível atualizar o cupom.',
        variant: 'destructive'
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Deletar cupom
  const deleteCoupon = async (couponId: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);

      const { error } = await supabase
        .from('service_coupons')
        .delete()
        .eq('id', couponId);

      if (error) throw error;

      toast({
        title: 'Sucesso',
        description: 'Cupom deletado com sucesso!'
      });

      await fetchCoupons();
      return true;
    } catch (err: any) {
      console.error('Erro ao deletar cupom:', err);
      setError(err.message);
      toast({
        title: 'Erro',
        description: 'Não foi possível deletar o cupom.',
        variant: 'destructive'
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Validar cupom (função pública)
  const validateCoupon = async (
    couponCode: string,
    serviceId: string,
    appointmentDate: Date,
    paymentMethod: 'cash' | 'online' | 'both'
  ): Promise<CouponValidationResult> => {
    try {
      // Para validação inicial, usar 'both' para não restringir por método de pagamento
      const methodToValidate = paymentMethod === 'both' ? 'cash' : paymentMethod;
      
      const { data, error } = await supabasePublic.rpc('validate_coupon', {
        p_coupon_code: couponCode,
        p_service_id: serviceId,
        p_appointment_date: appointmentDate.toISOString().split('T')[0],
        p_payment_method: methodToValidate
      });

      if (error) throw error;

      const result = data[0] as CouponValidationResult;
      
      // Se a validação falhou por método de pagamento e estamos fazendo validação inicial
      if (!result.is_valid && 
          result.error_message?.includes('método de pagamento') && 
          paymentMethod === 'both') {
        // Tentar com o outro método de pagamento
        const { data: data2, error: error2 } = await supabasePublic.rpc('validate_coupon', {
          p_coupon_code: couponCode,
          p_service_id: serviceId,
          p_appointment_date: appointmentDate.toISOString().split('T')[0],
          p_payment_method: 'online'
        });
        
        if (!error2 && data2[0]?.is_valid) {
          // Cupom é válido para pagamento online, retornar sucesso com aviso
          return {
            ...data2[0],
            payment_method_restriction: true
          } as CouponValidationResult;
        }
      }

      return result;
    } catch (err: any) {
      console.error('Erro ao validar cupom:', err);
      return {
        is_valid: false,
        error_message: 'Erro ao validar cupom'
      };
    }
  };

  // Validar cupom final com método de pagamento específico
  const validateCouponFinal = async (
    couponCode: string,
    serviceId: string,
    appointmentDate: Date,
    paymentMethod: 'cash' | 'online'
  ): Promise<CouponValidationResult> => {
    return validateCoupon(couponCode, serviceId, appointmentDate, paymentMethod);
  };

  // Aplicar cupom (função pública)
  const applyCoupon = async (
    couponId: string,
    appointmentId: string,
    originalPrice: number
  ): Promise<CouponApplicationResult> => {
    try {
      const { data, error } = await supabasePublic.rpc('apply_coupon', {
        p_coupon_id: couponId,
        p_appointment_id: appointmentId,
        p_original_price: originalPrice
      });

      if (error) throw error;

      return data[0] as CouponApplicationResult;
    } catch (err: any) {
      console.error('Erro ao aplicar cupom:', err);
      return {
        success: false,
        discount_amount: 0,
        final_price: originalPrice,
        error_message: 'Erro ao aplicar cupom'
      };
    }
  };

  // Buscar cupons por serviço (função pública)
  const getCouponsByService = async (serviceId: string): Promise<ServiceCoupon[]> => {
    try {
      const { data, error } = await supabasePublic
        .from('service_coupons')
        .select('*')
        .eq('service_id', serviceId)
        .eq('is_active', true)
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);

      if (error) throw error;
      
      return data || [];
    } catch (err: any) {
      console.error('Erro ao buscar cupons do serviço:', err);
      return [];
    }
  };

  useEffect(() => {
    if (professionalId) {
      fetchCoupons();
    }
  }, [professionalId]);

  return {
    coupons,
    isLoading,
    error,
    fetchCoupons,
    createCoupon,
    updateCoupon,
    deleteCoupon,
    validateCoupon,
    validateCouponFinal,
    applyCoupon,
    getCouponsByService
  };
};