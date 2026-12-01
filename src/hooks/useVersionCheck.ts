import { useEffect, useState } from 'react';
import { CacheManager } from '@/utils/cacheManager';
import { toast } from '@/hooks/use-toast';

/**
 * Hook para detectar e notificar sobre novas versões da aplicação
 */
export const useVersionCheck = () => {
  const [hasUpdate, setHasUpdate] = useState(false);

  useEffect(() => {
    const checkVersion = async () => {
      try {
        const updateAvailable = await CacheManager.checkForUpdates();
        
        if (updateAvailable && !hasUpdate) {
          setHasUpdate(true);
          
          const handleUpdate = async () => {
            await CacheManager.activateUpdate();
          };
          
          toast({
            title: "Nova versão disponível",
            description: "Clique em 'Atualizar' para carregar a versão mais recente",
            action: {
              label: "Atualizar",
              onClick: handleUpdate
            },
            duration: 30000, // 30 segundos
          });
        }
      } catch (error) {
        console.error('Erro ao verificar versão:', error);
      }
    };
    
    // Verificar ao carregar
    checkVersion();
    
    // Verificar a cada 5 minutos
    const interval = setInterval(checkVersion, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [hasUpdate]);

  return { hasUpdate };
};
