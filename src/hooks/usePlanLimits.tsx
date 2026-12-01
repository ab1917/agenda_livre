
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface PlanLimits {
  plan_name: string;
  monthly_bookings_limit: number | null;
  has_whatsapp_automation: boolean;
  has_payment_integration: boolean;
  has_reminders: boolean;
  has_advanced_reports: boolean;
  price_monthly: number;
  price_yearly: number;
}

export const usePlanLimits = (planName?: string) => {
  const [planLimits, setPlanLimits] = useState<PlanLimits | null>(null);
  const [allPlans, setAllPlans] = useState<PlanLimits[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const { data, error } = await supabase
          .from('plan_limits')
          .select('*')
          .order('price_monthly');

        if (error) throw error;
        
        setAllPlans(data || []);
        
        if (planName) {
          const plan = data?.find(p => p.plan_name === planName);
          setPlanLimits(plan || null);
        }
      } catch (error) {
        console.error('Erro ao buscar planos:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPlans();
  }, [planName]);

  const checkFeatureAccess = (feature: string): boolean => {
    if (!planLimits) return false;
    
    switch (feature) {
      case 'whatsapp_automation':
        return planLimits.has_whatsapp_automation;
      case 'payment_integration':
        return planLimits.has_payment_integration;
      case 'reminders':
        return planLimits.has_reminders;
      case 'advanced_reports':
        return planLimits.has_advanced_reports;
      default:
        return true;
    }
  };

  return {
    planLimits,
    allPlans,
    isLoading,
    checkFeatureAccess
  };
};
