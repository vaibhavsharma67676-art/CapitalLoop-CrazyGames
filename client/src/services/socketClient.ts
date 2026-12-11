import type { ClientToServerEvents, ServerToClientEvents } from '@capitalloop/shared';
import { io, type Socket } from 'socket.io-client';

export type TypedClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socketInstance: TypedClientSocket | null = null;

export function getServerUrl(): string | undefined {
  const raw = (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim();
  if (!raw) {
    return undefined;
  }
  return raw.replace(/\/+$/, '');
}

export function getSocket(): TypedClientSocket {
  if (!socketInstance) {
    const serverUrl = getServerUrl();

    if (!serverUrl && import.meta.env.PROD && typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (host.includes('crazygames') || host.includes('1001juegos')) {
        console.warn(
          '[CapitalLoop] VITE_SERVER_URL is not configured for this CrazyGames build. Socket connection may fail.'
        );
      }
    }

    socketInstance = io(serverUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
      withCredentials: false,
    });
  }
  return socketInstance;
}
