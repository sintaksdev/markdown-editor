import { useEffect, useRef, useState } from 'preact/hooks';
import { useRegisterSW } from 'virtual:pwa-register/preact';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type UpdateCheckResult = 'update-available' | 'up-to-date' | 'unavailable' | 'error';

export interface PwaState {
  needRefresh: boolean;
  offlineReady: boolean;
  canInstall: boolean;
  update: () => void;
  checkForUpdates: () => Promise<UpdateCheckResult>;
  install: () => void;
  dismissUpdate: () => void;
  dismissOffline: () => void;
}

export const usePwa = (): PwaState => {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) {
        registrationRef.current = registration;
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

  const checkForUpdates = async (): Promise<UpdateCheckResult> => {
    if (needRefresh) return 'update-available';
    if (!('serviceWorker' in navigator)) return 'unavailable';
    try {
      const registration =
        registrationRef.current ?? (await navigator.serviceWorker.getRegistration()) ?? null;
      if (!registration) return 'unavailable';
      registrationRef.current = registration;

      await registration.update();
      if (registration.waiting) {
        setNeedRefresh(true);
        return 'update-available';
      }
      const installing = registration.installing;
      if (installing) {
        const installed = await new Promise<boolean>((resolve) => {
          const onChange = () => {
            if (installing.state === 'installed') {
              installing.removeEventListener('statechange', onChange);
              resolve(Boolean(navigator.serviceWorker.controller));
            } else if (installing.state === 'redundant') {
              installing.removeEventListener('statechange', onChange);
              resolve(false);
            }
          };
          installing.addEventListener('statechange', onChange);
        });
        if (installed) {
          setNeedRefresh(true);
          return 'update-available';
        }
      }
      return 'up-to-date';
    } catch {
      return 'error';
    }
  };

  return {
    needRefresh,
    offlineReady,
    canInstall: installEvent !== null,
    update: () => void updateServiceWorker(true),
    checkForUpdates,
    install: () => {
      void installEvent?.prompt();
      setInstallEvent(null);
    },
    dismissUpdate: () => setNeedRefresh(false),
    dismissOffline: () => setOfflineReady(false),
  };
};
