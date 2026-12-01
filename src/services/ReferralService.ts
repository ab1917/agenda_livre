import { supabase } from '@/integrations/supabase/client';

const REFERRAL_STORAGE_KEY = 'voceagenda_ref';
const DISCOUNT_PERCENT = 25;

export interface ReferralCode {
  id: string;
  code: string;
  uses_count: number;
  created_at: string;
}

/** Gera um código único de 8 caracteres alfanumérico */
function generateCode(userId: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  // Usa os últimos 4 chars do userId + 4 aleatórios
  const suffix = userId.replace(/-/g, '').slice(-4).toUpperCase();
  let random = '';
  for (let i = 0; i < 4; i++) {
    random += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${random}${suffix}`;
}

export const ReferralService = {
  /** Busca ou cria o código de indicação do usuário */
  async getOrCreateCode(userId: string): Promise<ReferralCode | null> {
    try {
      // Buscar código existente
      const { data: existing } = await supabase
        .from('referral_codes')
        .select('id, code, uses_count, created_at')
        .eq('user_id', userId)
        .single();

      if (existing) return existing;

      // Criar novo código
      const code = generateCode(userId);
      const { data: created, error } = await supabase
        .from('referral_codes')
        .insert({ user_id: userId, code })
        .select('id, code, uses_count, created_at')
        .single();

      if (error) {
        console.error('Erro ao criar código de indicação:', error);
        return null;
      }
      return created;
    } catch (err) {
      console.error('ReferralService.getOrCreateCode:', err);
      return null;
    }
  },

  /** Valida se um código existe e retorna seus dados */
  async validateCode(code: string): Promise<{ valid: boolean; referralCodeId?: string }> {
    try {
      const { data } = await supabase
        .from('referral_codes')
        .select('id')
        .eq('code', code.toUpperCase())
        .single();

      if (data) return { valid: true, referralCodeId: data.id };
      return { valid: false };
    } catch {
      return { valid: false };
    }
  },

  /** Salva o código de referral no localStorage (chamado na landing page) */
  saveReferralFromUrl(): void {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      localStorage.setItem(REFERRAL_STORAGE_KEY, ref.toUpperCase());
    }
  },

  /** Retorna o código de referral salvo, se houver */
  getSavedReferral(): string | null {
    return localStorage.getItem(REFERRAL_STORAGE_KEY);
  },

  /** Remove o código de referral do localStorage (após uso) */
  clearReferral(): void {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
  },

  /** Retorna o percentual de desconto */
  getDiscountPercent(): number {
    return DISCOUNT_PERCENT;
  },

  /** Monta o link de indicação completo */
  buildReferralLink(code: string): string {
    return `https://voceagenda.app/?ref=${code}`;
  },
};
