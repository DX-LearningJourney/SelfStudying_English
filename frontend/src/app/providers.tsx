import { useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { refreshAccessToken } from '../lib/api/client';
import { useAuthStore } from '../stores/useAuthStore';
import { applyThemeToDom, useThemeStore } from '../stores/useThemeStore';
import { ToastViewport } from '../components/ui/overlay';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function BootstrapManager({ children }: { children: ReactNode }) {
  const theme = useThemeStore((s) => s.theme);
  const accent = useThemeStore((s) => s.accent);
  const bgPreset = useThemeStore((s) => s.bgPreset);
  const density = useThemeStore((s) => s.density);
  const setBootstrapped = useAuthStore((s) => s.setBootstrapped);

  useEffect(() => {
    applyThemeToDom({ theme, accent, bgPreset, density });
  }, [theme, accent, bgPreset, density]);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshAccessToken();
      if (active) setBootstrapped(true);
    })();
    return () => {
      active = false;
    };
  }, [setBootstrapped]);

  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <BootstrapManager>
          {children}
          <ToastViewport />
        </BootstrapManager>
      </MotionConfig>
    </QueryClientProvider>
  );
}
