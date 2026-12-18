import { useEffect, useState } from 'preact/hooks';
import { useRegisterSW } from 'virtual:pwa-register/preact';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaState {
  needRefresh: boolean;
  offlineReady: boolean;
  canInstall: boolean;
  update: () => void;
  install: () => void;
  dismissUpdate: () => void;
  dismissOffline: () => void;
}

export const usePwa = (): PwaState => {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) {
        setInterval(() => void registration.update(), 60 * 60 * 1000);
      }
    },
  });

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  return {
    needRefresh,
    offlineReady,
    canInstall: installEvent !== null,
    update: () => void updateServiceWorker(true),
    install: () => {
      void installEvent?.prompt();
      setInstallEvent(null);
    },
    dismissUpdate: () => setNeedRefresh(false),
    dismissOffline: () => setOfflineReady(false),
  };
};
