export type CrazyGamesDeviceType = 'desktop' | 'tablet' | 'mobile';

interface CrazyGamesSettings {
  disableChat?: boolean;
  muteAudio?: boolean;
}

interface CrazyGamesSystemInfo {
  device?: {
    type?: CrazyGamesDeviceType;
  };
}

interface CrazyGamesUser {
  username?: string;
  profilePictureUrl?: string;
}

interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown) => void;
}

interface CrazyGamesSDKv3 {
  init: () => Promise<void>;
  environment?: 'crazygames' | 'local' | 'disabled';
  game: {
    sdkGameLoadingStart?: () => void;
    sdkGameLoadingStop?: () => void;
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart: () => void;
    gameplayStop: () => void;
    happytime: () => void;
    inviteLink: (params: Record<string, string>) => string;
    getInviteParam?: (key: string) => string | null;
    isInstantMultiplayer?: boolean;
    settings?: CrazyGamesSettings;
    systemInfo?: CrazyGamesSystemInfo;
    addSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
    removeSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
  };
  ad: {
    requestAd: (type: 'midgame' | 'rewarded', callbacks?: CrazyGamesAdCallbacks) => void;
  };
  user?: {
    isUserAccountAvailable?: boolean;
    getUser?: () => Promise<CrazyGamesUser | null>;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDKv3;
    };
  }
}

let initialized = false;
let initPromise: Promise<boolean> | null = null;
let loadingStarted = false;
let loadingStopped = false;
let gameplayActive = false;

function getRawSdk(): CrazyGamesSDKv3 | null {
  if (typeof window === 'undefined') return null;
  return window.CrazyGames?.SDK ?? null;
}

export async function initCrazyGamesSdk(): Promise<boolean> {
  if (initialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const sdk = getRawSdk();
    if (!sdk || typeof sdk.init !== 'function') {
      return false;
    }
    try {
      await sdk.init();
      initialized = true;
      return true;
    } catch {
      return false;
    }
  })();

  return initPromise;
}

export function isCrazyGamesReady(): boolean {
  return initialized && Boolean(getRawSdk());
}

export function cgLoadingStart(): void {
  if (loadingStarted) return;
  loadingStarted = true;
  const sdk = getRawSdk();
  if (!sdk || !initialized) return;
  try {
    if (typeof sdk.game.loadingStart === 'function') {
      sdk.game.loadingStart();
    } else if (typeof sdk.game.sdkGameLoadingStart === 'function') {
      sdk.game.sdkGameLoadingStart();
    }
  } catch {
    // Safe fallback on localhost / disabled environments
  }
}

export function cgLoadingStop(): void {
  if (loadingStopped) return;
  loadingStopped = true;
  const sdk = getRawSdk();
  if (!sdk || !initialized) return;
  try {
    if (typeof sdk.game.loadingStop === 'function') {
      sdk.game.loadingStop();
    } else if (typeof sdk.game.sdkGameLoadingStop === 'function') {
      sdk.game.sdkGameLoadingStop();
    }
  } catch {
    // Safe fallback
  }
}

export function cgGameplayStart(): void {
  if (gameplayActive) return;
  gameplayActive = true;
  const sdk = getRawSdk();
  if (!sdk || !initialized) return;
  try {
    sdk.game.gameplayStart();
  } catch {
    // Safe fallback
  }
}

export function cgGameplayStop(): void {
  if (!gameplayActive) return;
  gameplayActive = false;
  const sdk = getRawSdk();
  if (!sdk || !initialized) return;
  try {
    sdk.game.gameplayStop();
  } catch {
    // Safe fallback
  }
}

export function cgHappytime(): void {
  const sdk = getRawSdk();
  if (!sdk || !initialized) return;
  try {
    sdk.game.happytime();
  } catch {
    // Safe fallback
  }
}

export function cgGetInviteLink(roomCode: string): string {
  const cleanCode = roomCode.trim().toUpperCase();
  const sdk = getRawSdk();
  if (sdk && initialized && typeof sdk.game.inviteLink === 'function') {
    try {
      const link = sdk.game.inviteLink({ roomId: cleanCode });
      if (link && link.length > 0) return link;
    } catch {
      // Fallback below
    }
  }
  return cleanCode;
}

export function cgGetInviteRoomId(): string {
  const sdk = getRawSdk();
  if (sdk && initialized && typeof sdk.game.getInviteParam === 'function') {
    try {
      const param = sdk.game.getInviteParam('roomId');
      if (param) {
        const cleaned = param.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (cleaned.length === 5) return cleaned;
      }
    } catch {
      // Fallback to URL inspection
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get('roomId') ?? params.get('room') ?? params.get('code') ?? '';
      const cleanedQuery = fromQuery.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleanedQuery.length === 5) return cleanedQuery;

      const pathMatch = window.location.pathname.match(/^\/(?:join|room)\/([A-Za-z0-9]{5})$/i);
      if (pathMatch?.[1]) return pathMatch[1].toUpperCase();
    } catch {
      // Ignore URL parse error
    }
  }

  return '';
}

export function cgIsInstantMultiplayer(): boolean {
  const sdk = getRawSdk();
  if (!sdk || !initialized) return false;
  try {
    return Boolean(sdk.game.isInstantMultiplayer);
  } catch {
    return false;
  }
}

export function cgIsChatDisabled(): boolean {
  const sdk = getRawSdk();
  if (!sdk || !initialized) return false;
  try {
    return Boolean(sdk.game.settings?.disableChat);
  } catch {
    return false;
  }
}

export function cgIsAudioMuted(): boolean {
  const sdk = getRawSdk();
  if (!sdk || !initialized) return false;
  try {
    return Boolean(sdk.game.settings?.muteAudio);
  } catch {
    return false;
  }
}

export function cgGetDeviceType(): CrazyGamesDeviceType {
  const sdk = getRawSdk();
  if (sdk && initialized) {
    const type = sdk.game.systemInfo?.device?.type;
    if (type === 'desktop' || type === 'tablet' || type === 'mobile') {
      return type;
    }
  }
  if (typeof window !== 'undefined') {
    return window.innerWidth <= 860 ? 'mobile' : 'desktop';
  }
  return 'desktop';
}

export function cgSubscribeSettings(
  onChange: (settings: CrazyGamesSettings) => void,
): () => void {
  const sdk = getRawSdk();
  if (!sdk || !initialized || typeof sdk.game.addSettingsChangeListener !== 'function') {
    return () => {};
  }
  try {
    sdk.game.addSettingsChangeListener(onChange);
    return () => {
      try {
        sdk.game.removeSettingsChangeListener?.(onChange);
      } catch {
        // Ignore cleanup failure
      }
    };
  } catch {
    return () => {};
  }
}

export async function cgGetGuestDisplayName(): Promise<string | null> {
  const sdk = getRawSdk();
  if (!sdk || !initialized || !sdk.user?.isUserAccountAvailable || !sdk.user.getUser) {
    return null;
  }
  try {
    const user = await sdk.user.getUser();
    const raw = user?.username?.trim();
    return raw && raw.length >= 2 ? raw.slice(0, 18) : null;
  } catch {
    return null;
  }
}

export interface AdRequestHandlers {
  onStart?: () => void;
  onFinish?: () => void;
  onError?: () => void;
}

export function cgRequestAd(
  type: 'midgame' | 'rewarded',
  handlers: AdRequestHandlers = {},
): Promise<boolean> {
  return new Promise((resolve) => {
    const sdk = getRawSdk();
    if (!sdk || !initialized || typeof sdk.ad?.requestAd !== 'function') {
      handlers.onFinish?.();
      resolve(false);
      return;
    }

    let settled = false;
    const finish = (completed: boolean) => {
      if (settled) return;
      settled = true;
      if (completed) {
        handlers.onFinish?.();
      } else {
        handlers.onError?.();
      }
      resolve(completed);
    };

    try {
      sdk.ad.requestAd(type, {
        adStarted: () => {
          handlers.onStart?.();
        },
        adFinished: () => {
          finish(true);
        },
        adError: () => {
          finish(false);
        },
      });
    } catch {
      finish(false);
    }
  });
}
