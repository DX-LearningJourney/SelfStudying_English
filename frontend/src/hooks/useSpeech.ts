import { useCallback, useEffect, useState } from 'react';
import { useThemeStore } from '../stores/useThemeStore';

export function useSpeech() {
  const defaultSpeed = useThemeStore((s) => s.audioSpeed);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeakingText(null);
  }, [supported]);

  const speak = useCallback(
    (text: string, rateOverride?: number) => {
      if (!supported || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rateOverride ?? defaultSpeed ?? 1.0;

      const voices = window.speechSynthesis.getVoices();
      const enVoice =
        voices.find((v) => v.lang === 'en-US' && v.localService) ??
        voices.find((v) => v.lang.startsWith('en'));
      if (enVoice) utter.voice = enVoice;

      utter.onstart = () => setSpeakingText(text);
      utter.onend = () => setSpeakingText((cur) => (cur === text ? null : cur));
      utter.onerror = () => setSpeakingText(null);
      window.speechSynthesis.speak(utter);
    },
    [defaultSpeed, supported],
  );

  useEffect(() => {
    return () => {
      if (supported) window.speechSynthesis.cancel();
    };
  }, [supported]);

  return { speak, stop, speakingText, supported };
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return online;
}
