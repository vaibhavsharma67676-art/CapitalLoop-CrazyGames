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
  banner?: {
    requestResponsiveBanner?: (containerId: string) => Promise<void> | void;
    clearBanner?: (containerId: string) => void;
    clearAllBanners?: () => void;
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
  try {
    return window.CrazyGames?.SDK ?? null;
  } catch {
    return null;
  }
}

function getActiveSdk(): CrazyGamesSDKv3 | null {
  if (!initialized) return null;
  const sdk = getRawSdk();
  if (!sdk) return null;
  try {
    if (sdk.environment === 'disabled') return null;
    return sdk;
  } catch {
    return null;
  }
}

export async function initCrazyGamesSdk(): Promise<boolean> {
  if (initialized) return isCrazyGamesReady();
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const sdk = getRawSdk();
    if (!sdk || typeof sdk.init !== 'function') {
      return false;
    }
    try {
      await sdk.init();
      if (sdk.environment === 'disabled') {
        initialized = false;
        return false;
      }
      // Verify sdk.game getter does not throw on restricted domains
      void sdk.game;
      initialized = true;
      return true;
    } catch {
      initialized = false;
      return false;
    }
  })();

  return initPromise;
}

export function isCrazyGamesReady(): boolean {
  return Boolean(getActiveSdk());
}

export function cgLoadingStart(): void {
  if (loadingStarted) return;
  loadingStarted = true;
  const sdk = getActiveSdk();
  if (!sdk) return;
  try {
    if (typeof sdk.game.loadingStart === 'function') {
      sdk.game.loadingStart();
    } else if (typeof sdk.game.sdkGameLoadingStart === 'function') {
      sdk.game.sdkGameLoadingStart();
    }
  } catch {
    // Safe fallback
  }
}

export function cgLoadingStop(): void {
  if (loadingStopped) return;
  loadingStopped = true;
  const sdk = getActiveSdk();
  if (!sdk) return;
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
  const sdk = getActiveSdk();
  if (!sdk) return;
  try {
    sdk.game.gameplayStart();
  } catch {
    // Safe fallback
  }
}

export function cgGameplayStop(): void {
  if (!gameplayActive) return;
  gameplayActive = false;
  const sdk = getActiveSdk();
  if (!sdk) return;
  try {
    sdk.game.gameplayStop();
  } catch {
    // Safe fallback
  }
}

export function cgHappytime(): void {
  const sdk = getActiveSdk();
  if (!sdk) return;
  try {
    sdk.game.happytime();
  } catch {
    // Safe fallback
  }
}

export function cgGetInviteLink(roomCode: string): string {
  const cleanCode = roomCode.trim().toUpperCase();
  const sdk = getActiveSdk();
  if (sdk) {
    try {
      if (typeof sdk.game.inviteLink === 'function') {
        const link = sdk.game.inviteLink({ roomId: cleanCode });
        if (link && link.length > 0) return link;
      }
    } catch {
      // Fallback below
    }
  }
  return cleanCode;
}

export function cgGetInviteRoomId(): string {
  const sdk = getActiveSdk();
  if (sdk) {
    try {
      if (typeof sdk.game.getInviteParam === 'function') {
        const param = sdk.game.getInviteParam('roomId');
        if (param) {
          const cleaned = param.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (cleaned.length === 5) return cleaned;
        }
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
  const sdk = getActiveSdk();
  if (!sdk) return false;
  try {
    return Boolean(sdk.game.isInstantMultiplayer);
  } catch {
    return false;
  }
}

export function cgIsChatDisabled(): boolean {
  const sdk = getActiveSdk();
  if (!sdk) return false;
  try {
    return Boolean(sdk.game.settings?.disableChat);
  } catch {
    return false;
  }
}

export function cgIsAudioMuted(): boolean {
  const sdk = getActiveSdk();
  if (!sdk) return false;
  try {
    return Boolean(sdk.game.settings?.muteAudio);
  } catch {
    return false;
  }
}

export function cgGetDeviceType(): CrazyGamesDeviceType {
  const sdk = getActiveSdk();
  if (sdk) {
    try {
      const type = sdk.game.systemInfo?.device?.type;
      if (type === 'desktop' || type === 'tablet' || type === 'mobile') {
        return type;
      }
    } catch {
      // Fallback below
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
  const sdk = getActiveSdk();
  if (!sdk) return () => {};
  try {
    if (typeof sdk.game.addSettingsChangeListener !== 'function') {
      return () => {};
    }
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
  const sdk = getActiveSdk();
  if (!sdk) return null;
  try {
    if (!sdk.user?.isUserAccountAvailable || !sdk.user.getUser) {
      return null;
    }
    const user = await sdk.user.getUser();
    const raw = user?.username?.trim();
    return raw && raw.length >= 2 ? raw.slice(0, 18) : null;
  } catch {
    return null;
  }
}

export async function cgRequestResponsiveBanner(containerId: string): Promise<boolean> {
  const sdk = getActiveSdk();
  if (!sdk) return false;
  try {
    if (typeof sdk.banner?.requestResponsiveBanner !== 'function') {
      return false;
    }
    await sdk.banner.requestResponsiveBanner(containerId);
    return true;
  } catch {
    return false;
  }
}

export function cgClearBanner(containerId: string): void {
  const sdk = getActiveSdk();
  if (!sdk) return;
  try {
    sdk.banner?.clearBanner?.(containerId);
  } catch {
    // Ignore cleanup errors
  }
}

export function cgClearAllBanners(): void {
  const sdk = getActiveSdk();
  if (!sdk) return;
  try {
    sdk.banner?.clearAllBanners?.();
  } catch {
    // Ignore cleanup errors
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
    const sdk = getActiveSdk();
    if (!sdk) {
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
      if (typeof sdk.ad?.requestAd !== 'function') {
        finish(false);
        return;
      }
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
