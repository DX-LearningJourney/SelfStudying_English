import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '../stores/useAuthStore';

let socketInstance: Socket | null = null;

export function getChallengeSocket(): Socket {
  const token = useAuthStore.getState().accessToken;
  const wsBase =
    (import.meta.env.VITE_WS_URL as string | undefined)?.trim() || window.location.origin;

  if (socketInstance) {
    socketInstance.auth = { token };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  socketInstance = io(`${wsBase}/challenge`, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  return socketInstance;
}

export function disconnectChallengeSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
