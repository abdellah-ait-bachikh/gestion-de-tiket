// hooks/useBrowserNotification.ts
import { useEffect, useCallback, useState, useRef } from "react";

interface BrowserNotificationOptions {
  requireInteraction?: boolean;
  silent?: boolean;
  sound?: string;
  tag?: string;
  icon?: string;
  badge?: string;
  soundEnabled?: boolean;
}

interface NotificationData {
  title: string;
  body: string;
  icon?: string;
  sound?: string;
  data?: any;
  onClick?: () => void;
}

// Sons prédéfinis disponibles
export const NotificationSounds = {
  DEFAULT: "/sounds/notification.mp3",
  URGENT: "/sounds/notification.mp3",
  SOFT: "/sounds/notification.mp3",
  CHIME: "/sounds/notification.mp3",
  BELL: "/sounds/notification.mp3",
} as const;

export type NotificationSoundType = keyof typeof NotificationSounds;

export function useBrowserNotification() {
  const [permission, setPermission] =
    useState<NotificationPermission>("default");
  const [isSupported, setIsSupported] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Vérifier le support et la permission au chargement
  useEffect(() => {
    const supported = "Notification" in window;
    setIsSupported(supported);

    if (supported) {
      setPermission(Notification.permission);
    }

    // Charger la préférence de son depuis localStorage
    const savedSoundPreference = localStorage.getItem(
      "notification-sound-enabled",
    );
    if (savedSoundPreference !== null) {
      setSoundEnabled(savedSoundPreference === "true");
    }

    // Créer l'élément audio
    audioRef.current = new Audio();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Jouer un son
  const playSound = useCallback(
    async (soundUrl: string) => {
      if (!soundEnabled) return;

      try {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
          audioRef.current.src = soundUrl;
          await audioRef.current.play();
        }
      } catch (error) {
        console.error("Erreur lors de la lecture du son:", error);
      }
    },
    [soundEnabled],
  );

  // Demander la permission
  const requestPermission = useCallback(async () => {
    if (!isSupported) {
      console.warn(
        "Les notifications ne sont pas supportées par ce navigateur",
      );
      return false;
    }

    if (permission === "granted") {
      return true;
    }

    if (permission === "denied") {
      console.warn("Les notifications sont bloquées par l'utilisateur");
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      // Si l'utilisateur accepte, jouer un son de test
      if (result === "granted" && soundEnabled) {
        setTimeout(() => {
          playSound("/sounds/soft-notification.mp3").catch(console.error);
        }, 500);
      }

      return result === "granted";
    } catch (error) {
      console.error("Erreur lors de la demande de permission:", error);
      return false;
    }
  }, [isSupported, permission, soundEnabled, playSound]);

  // Envoyer une notification avec son
  const sendNotification = useCallback(
    (notification: NotificationData, options?: BrowserNotificationOptions) => {
      if (!isSupported) return null;
      if (permission !== "granted") return null;

      // Jouer le son si spécifié
      const soundToPlay = notification.sound || options?.sound;
      if (soundToPlay && options?.soundEnabled !== false) {
        playSound(soundToPlay);
      }

      try {
        const notificationObj = new Notification(notification.title, {
          body: notification.body,
          icon: notification.icon || "/favicon.ico",
          tag: options?.tag,
          requireInteraction: options?.requireInteraction || false,
          silent: options?.silent || false,
          data: notification.data,
        });

        if (notification.onClick) {
          notificationObj.onclick = () => {
            notification.onClick?.();
            notificationObj.close();
          };
        }

        // Fermer automatiquement après 5 secondes par défaut
        if (!options?.requireInteraction) {
          setTimeout(() => notificationObj.close(), 5000);
        }

        return notificationObj;
      } catch (error) {
        console.error("Erreur lors de l'envoi de la notification:", error);
        return null;
      }
    },
    [isSupported, permission, playSound],
  );

  // Activer/désactiver les sons
  const toggleSound = useCallback(() => {
    const newState = !soundEnabled;
    setSoundEnabled(newState);
    localStorage.setItem("notification-sound-enabled", String(newState));
    return newState;
  }, [soundEnabled]);

  // Précharger un son
  const preloadSound = useCallback((soundUrl: string) => {
    if (audioRef.current) {
      const audio = new Audio();
      audio.src = soundUrl;
      audio.load();
    }
  }, []);

  // Jouer un son de test
  const playTestSound = useCallback(
    async (soundType: NotificationSoundType = "SOFT") => {
      const soundUrl = NotificationSounds[soundType];
      if (soundUrl) {
        await playSound(soundUrl);
      }
    },
    [playSound],
  );

  return {
    isSupported,
    permission,
    soundEnabled,
    requestPermission,
    sendNotification,
    toggleSound,
    preloadSound,
    playTestSound,
    playSound,
    NotificationSounds,
  };
}
