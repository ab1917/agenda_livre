import { useState, useEffect } from 'react';
import { Gift, Copy, Share2, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ReferralService, ReferralCode } from '@/services/ReferralService';
import { useToast } from '@/hooks/use-toast';

interface ShareAppButtonProps {
  isCollapsed?: boolean;
  popoverDirection?: 'up' | 'down';
}

export function ShareAppButton({ isCollapsed = false, popoverDirection = 'up' }: ShareAppButtonProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [referralCode, setReferralCode] = useState<ReferralCode | null>(null);
  const [referralLink, setReferralLink] = useState('');

  useEffect(() => {
    if (user?.id) {
      ReferralService.getOrCreateCode(user.id).then((code) => {
        if (code) {
          setReferralCode(code);
          setReferralLink(ReferralService.buildReferralLink(code.code));
        }
      });
    }
  }, [user?.id]);

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink || 'https://voceagenda.app');
    toast({ title: 'Link copiado!', description: 'Compartilhe com outros profissionais.' });
  };

  const handleShare = () => {
    const link = referralLink || 'https://voceagenda.app';
    const text = referralCode
      ? `Experimente o Você Agenda! Automatize seus agendamentos com WhatsApp. Use meu link e ganhe ${ReferralService.getDiscountPercent()}% de desconto: ${link}`
      : `Experimente o Você Agenda! Automatize seus agendamentos com WhatsApp: ${link}`;

    if (navigator.share) {
      navigator.share({ title: 'Você Agenda', text, url: link });
    } else {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center w-full hover:bg-green-50 rounded-lg p-2 transition-colors duration-200 text-green-600 ${
          isCollapsed ? 'justify-center' : 'gap-2'
        }`}
        title="Indicar Você Agenda"
      >
        <Gift className="w-4 h-4 flex-shrink-0" />
        {!isCollapsed && <span className="text-xs font-medium truncate">Indique e Ganhe</span>}
      </button>

      {open && (
        <>
          {/* Overlay */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

          {/* Popover */}
          <div className={`absolute ${popoverDirection === 'down' ? 'top-full mt-2 right-0' : 'bottom-full left-0 mb-2'} w-72 bg-white border border-green-200 rounded-xl shadow-xl z-50 p-4`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-green-600" />
                <span className="text-sm font-semibold text-gray-800">Indique e Ganhe</span>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-500 mb-3">
              Compartilhe o Você Agenda com outros profissionais. Quem se cadastrar pelo seu link ganha{' '}
              <strong>{ReferralService.getDiscountPercent()}% de desconto</strong> no plano Start ou Pro.
            </p>

            {referralCode && (
              <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 mb-3 text-center">
                <p className="text-xs text-gray-500 mb-0.5">Seu código</p>
                <p className="font-mono font-bold text-green-700 tracking-widest text-base">{referralCode.code}</p>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium border border-green-300 text-green-700 hover:bg-green-50 rounded-lg py-2 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar link
              </button>
              <button
                onClick={handleShare}
                className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium bg-green-600 hover:bg-green-700 text-white rounded-lg py-2 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                Compartilhar
              </button>
            </div>

            {referralCode && (
              <p className="text-xs text-gray-400 text-center mt-2">
                {referralCode.uses_count} indicação{referralCode.uses_count !== 1 ? 'ões' : ''} realizada{referralCode.uses_count !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
