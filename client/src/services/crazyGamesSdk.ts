export type CrazyGamesEnvironment = 'crazygames' | 'local' | 'disabled';
export type CrazyGamesAdType = 'midgame' | 'rewarded';

export interface CrazyGamesSettings {
  muteAudio: boolean;
  disableChat: boolean;
}

export interface AdRequestResult {
  completed: boolean;
  error?: string;
}

interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown) => void;
}

interface CrazyGamesSDKv3 {
  environment?: CrazyGamesEnvironment;
  init: () => Promise<void>;
  ad: {
    requestAd: (adType: CrazyGamesAdType, callbacks?: CrazyGamesAdCallbacks) => void;
  };
  game: {
    gameplayStart: () => void;
    gameplayStop: () => void;
    loadingStart: () => void;
    loadingStop: () => void;
    happytime: () => void;
    inviteLink: (params: Record<string, string>) => string;
    showInviteButton?: (params: Record<string, string>) => string;
    hideInviteButton?: () => void;
    getInviteParam?: (paramName: string) => string | null;
    settings?: Partial<CrazyGamesSettings>;
    addSettingsChangeListener?: (
      listener: (key: keyof CrazyGamesSettings | string, value: boolean) => void
    ) => void;
    removeSettingsChangeListener?: (
      listener: (key: keyof CrazyGamesSettings | string, value: boolean) => void
    ) => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDKv3;
    };
  }
}

type AdStateListener = (isAdPlaying: boolean) => void;
type SettingsListener = (settings: CrazyGamesSettings) => void;

let initPromise: Promise<boolean> | null = null;
let sdkReady = false;
let loadingActive = false;
let gameplayActive = false;
let adInProgress = false;

let currentSettings: CrazyGamesSettings = {
  muteAudio: false,
  disableChat: false,
};

const adStateListeners = new Set<AdStateListener>();
const settingsListeners = new Set<SettingsListener>();

function getRawSdk(): CrazyGamesSDKv3 | null {
  if (typeof window === 'undefined') return null;
  return window.CrazyGames?.SDK ?? null;
}

function notifyAdState(playing: boolean): void {
  adInProgress = playing;
  adStateListeners.forEach((listener) => {
    try {
      listener(playing);
    } catch {
      // Prevent listener crash from breaking ad lifecycle
    }
  });
}

function notifySettingsChange(): void {
  const snapshot: CrazyGamesSettings = { ...currentSettings };
  settingsListeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

export function isCrazyGamesAvailable(): boolean {
  return sdkReady && getRawSdk() !== null;
}

export function getCrazyGamesEnvironment(): CrazyGamesEnvironment {
  const sdk = getRawSdk();
  return sdk?.environment ?? 'disabled';
}

export function isAdPlaying(): boolean {
  return adInProgress;
}

export function getSdkSettings(): CrazyGamesSettings {
  return { ...currentSettings };
}

export function onAdStateChange(listener: AdStateListener): () => void {
  adStateListeners.add(listener);
  return () => {
    adStateListeners.delete(listener);
  };
}

export function onSdkSettingsChange(listener: SettingsListener): () => void {
  settingsListeners.add(listener);
  listener({ ...currentSettings });
  return () => {
    settingsListeners.delete(listener);
  };
}

export async function initCrazyGamesSdk(): Promise<boolean> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const sdk = getRawSdk();
    if (!sdk || typeof sdk.init !== 'function') {
      sdkReady = false;
      return false;
    }

    try {
      await sdk.init();
      sdkReady = true;

      if (sdk.game?.settings) {
        currentSettings = {
          muteAudio: Boolean(sdk.game.settings.muteAudio),
          disableChat: Boolean(sdk.game.settings.disableChat),
        };
        notifySettingsChange();
      }

      if (typeof sdk.game?.addSettingsChangeListener === 'function') {
        sdk.game.addSettingsChangeListener((key, value) => {
          if (key === 'muteAudio') {
            currentSettings.muteAudio = Boolean(value);
            notifySettingsChange();
          } else if (key === 'disableChat') {
            currentSettings.disableChat = Boolean(value);
            notifySettingsChange();
          }
        });
      }

      return true;
    } catch (err) {
      console.warn('[CrazyGames SDK] init failed, running in standalone fallback mode:', err);
      sdkReady = false;
      return false;
    }
  })();

  return initPromise;
}

export function cgLoadingStart(): void {
  if (loadingActive) return;
  loadingActive = true;
  const sdk = getRawSdk();
  if (!sdkReady || !sdk) return;
  try {
    sdk.game.loadingStart();
  } catch {
    // Safe fallback
  }
}

export function cgLoadingStop(): void {
  if (!loadingActive) return;
  loadingActive = false;
  const sdk = getRawSdk();
  if (!sdkReady || !sdk) return;
  try {
    sdk.game.loadingStop();
  } catch {
    // Safe fallback
  }
}

export function cgGameplayStart(): void {
  if (gameplayActive) return;
  gameplayActive = true;
  const sdk = getRawSdk();
  if (!sdkReady || !sdk) return;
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
  if (!sdkReady || !sdk) return;
  try {
    sdk.game.gameplayStop();
  } catch {
    // Safe fallback
  }
}

export function cgHappytime(): void {
  const sdk = getRawSdk();
  if (!sdkReady || !sdk) return;
  try {
    sdk.game.happytime();
  } catch {
    // Safe fallback
  }
}

function requestCrazyGamesAd(adType: CrazyGamesAdType): Promise<AdRequestResult> {
  if (adInProgress) {
    return Promise.resolve({ completed: false, error: 'ad_already_in_progress' });
  }

  const sdk = getRawSdk();
  if (!sdkReady || !sdk?.ad?.requestAd) {
    // Local / standalone fallback: do not block gameplay
    return Promise.resolve({
      completed: adType === 'rewarded' ? import.meta.env.DEV : false,
      error: 'sdk_unavailable',
    });
  }

  const wasGameplayActive = gameplayActive;

  return new Promise<AdRequestResult>((resolve) => {
    let settled = false;

    const finalize = (result: AdRequestResult) => {
      if (settled) return;
      settled = true;
      notifyAdState(false);
      if (wasGameplayActive) {
        cgGameplayStart();
      }
      resolve(result);
    };

    try {
      sdk.ad.requestAd(adType, {
        adStarted: () => {
          if (wasGameplayActive) {
            cgGameplayStop();
          }
          notifyAdState(true);
        },
        adFinished: () => {
          finalize({ completed: true });
        },
        adError: (error: unknown) => {
          const message =
            typeof error === 'object' && error !== null && 'message' in error
              ? String((error as { message?: unknown }).message)
              : String(error ?? 'ad_error');
          finalize({ completed: false, error: message });
        },
      });
    } catch (err) {
      finalize({
        completed: false,
        error: err instanceof Error ? err.message : 'ad_exception',
      });
    }
  });
}

export function requestMidgameAd(): Promise<AdRequestResult> {
  return requestCrazyGamesAd('midgame');
}

export function requestRewardedAd(): Promise<AdRequestResult> {
  return requestCrazyGamesAd('rewarded');
}

export function createCrazyGamesInviteLink(roomCode: string): string {
  const cleanCode = roomCode.trim().toUpperCase();
  const sdk = getRawSdk();

  if (sdkReady && sdk?.game?.inviteLink) {
    try {
      return sdk.game.inviteLink({ roomCode: cleanCode });
    } catch {
      // Fallback below
    }
  }

  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.searchParams.set('roomCode', cleanCode);
    return url.toString();
  }

  return cleanCode;
}

export function showCrazyGamesInviteButton(roomCode: string): void {
  const cleanCode = roomCode.trim().toUpperCase();
  const sdk = getRawSdk();
  if (!sdkReady || !sdk?.game?.showInviteButton) return;
  try {
    sdk.game.showInviteButton({ roomCode: cleanCode });
  } catch {
    // Safe fallback
  }
}

export function hideCrazyGamesInviteButton(): void {
  const sdk = getRawSdk();
  if (!sdkReady || !sdk?.game?.hideInviteButton) return;
  try {
    sdk.game.hideInviteButton();
  } catch {
    // Safe fallback
  }
}

export function getCrazyGamesInviteRoomCode(): string | null {
  const sdk = getRawSdk();
  if (sdkReady && sdk?.game?.getInviteParam) {
    try {
      const param = sdk.game.getInviteParam('roomCode') || sdk.game.getInviteParam('room');
      if (param) return param.trim().toUpperCase();
    } catch {
      // Fallback to URL search params
    }
  }

  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('roomCode') || params.get('room');
    if (code) return code.trim().toUpperCase();
  }

  return null;
}
