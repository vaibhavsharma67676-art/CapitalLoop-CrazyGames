export type CrazyAdType = 'midgame' | 'rewarded';

export interface CrazyAdResult {
  completed: boolean;
  error?: string;
}

type BooleanListener = (value: boolean) => void;

interface CrazyGamesSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown) => void;
}

interface CrazyGamesSdkV3 {
  environment?: 'crazygames' | 'local' | 'disabled' | string;
  init: () => Promise<void>;
  game?: {
    isInstantMultiplayer?: boolean;
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    inviteLink?: (params: Record<string, string>) => string;
    showInviteButton?: (params: Record<string, string>) => string;
    hideInviteButton?: () => void;
    getInviteParam?: (key: string) => string | null;
    settings?: CrazyGamesSettings;
    addSettingsChangeListener?: (listener: (key: string, value: unknown) => void) => void;
  };
  ad?: {
    requestAd: (type: CrazyAdType, callbacks?: CrazyGamesAdCallbacks) => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSdkV3;
    };
  }
}

let initPromise: Promise<boolean> | null = null;
let sdkInitialized = false;
let isLoadingActive = false;
let loadingRequestedBeforeInit = false;
let loadingStoppedBeforeInit = false;
let isGameplayActive = false;
let adInProgress = false;
let portalMuted = false;
let adMuted = false;
let chatDisabled = false;

const muteListeners = new Set<BooleanListener>();
const adPauseListeners = new Set<BooleanListener>();
const chatDisabledListeners = new Set<BooleanListener>();

function getRawSdk(): CrazyGamesSdkV3 | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.CrazyGames?.SDK ?? null;
}

function emitMuteState(): void {
  const effectiveMuted = portalMuted || adMuted;
  for (const listener of muteListeners) {
    try {
      listener(effectiveMuted);
    } catch (err) {
      console.warn('[CrazyGamesSDK] Mute listener error:', err);
    }
  }
}

function emitAdPauseState(paused: boolean): void {
  for (const listener of adPauseListeners) {
    try {
      listener(paused);
    } catch (err) {
      console.warn('[CrazyGamesSDK] Pause listener error:', err);
    }
  }
}

function emitChatDisabledState(): void {
  for (const listener of chatDisabledListeners) {
    try {
      listener(chatDisabled);
    } catch (err) {
      console.warn('[CrazyGamesSDK] Chat setting listener error:', err);
    }
  }
}

export function isCrazyGamesForcedMuted(): boolean {
  return portalMuted || adMuted;
}

export function isCrazyGamesAdRunning(): boolean {
  return adInProgress;
}

export function isCrazyGamesChatDisabled(): boolean {
  const sdk = getRawSdk();
  if (sdkInitialized && typeof sdk?.game?.settings?.disableChat === 'boolean') {
    return sdk.game.settings.disableChat;
  }
  return chatDisabled;
}

export function isCrazyGamesInstantMultiplayer(): boolean {
  const sdk = getRawSdk();
  return Boolean(sdkInitialized && sdk?.game?.isInstantMultiplayer);
}

export function subscribeCrazyGamesMute(listener: BooleanListener): () => void {
  muteListeners.add(listener);
  listener(isCrazyGamesForcedMuted());
  return () => {
    muteListeners.delete(listener);
  };
}

export function subscribeCrazyGamesAdPause(listener: BooleanListener): () => void {
  adPauseListeners.add(listener);
  listener(adInProgress);
  return () => {
    adPauseListeners.delete(listener);
  };
}

export function subscribeCrazyGamesChatDisabled(listener: BooleanListener): () => void {
  chatDisabledListeners.add(listener);
  listener(isCrazyGamesChatDisabled());
  return () => {
    chatDisabledListeners.delete(listener);
  };
}

export async function initCrazyGamesSdk(): Promise<boolean> {
  if (sdkInitialized) {
    return true;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const sdk = getRawSdk();
    if (!sdk || typeof sdk.init !== 'function') {
      return false;
    }

    try {
      await sdk.init();
      sdkInitialized = true;

      if (sdk.game?.settings) {
        if (typeof sdk.game.settings.muteAudio === 'boolean') {
          portalMuted = sdk.game.settings.muteAudio;
          emitMuteState();
        }
        if (typeof sdk.game.settings.disableChat === 'boolean') {
          chatDisabled = sdk.game.settings.disableChat;
          emitChatDisabledState();
        }
      }

      if (typeof sdk.game?.addSettingsChangeListener === 'function') {
        sdk.game.addSettingsChangeListener((key: string, value: unknown) => {
          if (key === 'muteAudio') {
            portalMuted = Boolean(value);
            emitMuteState();
          } else if (key === 'disableChat') {
            chatDisabled = Boolean(value);
            emitChatDisabledState();
          }
        });
      }

      // Replay queued loading lifecycle strictly AFTER sdk.init() resolves
      if (loadingRequestedBeforeInit) {
        loadingRequestedBeforeInit = false;
        try {
          sdk.game?.loadingStart?.();
          isLoadingActive = true;
          if (loadingStoppedBeforeInit) {
            loadingStoppedBeforeInit = false;
            sdk.game?.loadingStop?.();
            isLoadingActive = false;
          }
        } catch (err) {
          console.warn('[CrazyGamesSDK] Deferred loading lifecycle error:', err);
          isLoadingActive = false;
        }
      }

      return true;
    } catch (err) {
      console.warn('[CrazyGamesSDK] Init skipped/failed (safe fallback active):', err);
      return false;
    }
  })();

  return initPromise;
}

export function sdkLoadingStart(): void {
  if (isLoadingActive) return;
  if (!sdkInitialized) {
    loadingRequestedBeforeInit = true;
    loadingStoppedBeforeInit = false;
    return;
  }

  const sdk = getRawSdk();
  try {
    sdk?.game?.loadingStart?.();
    isLoadingActive = true;
  } catch (err) {
    console.warn('[CrazyGamesSDK] loadingStart error:', err);
  }
}

export function sdkLoadingStop(): void {
  if (!sdkInitialized) {
    if (loadingRequestedBeforeInit) {
      loadingStoppedBeforeInit = true;
    }
    return;
  }

  if (!isLoadingActive) return;
  const sdk = getRawSdk();
  try {
    sdk?.game?.loadingStop?.();
  } catch (err) {
    console.warn('[CrazyGamesSDK] loadingStop error:', err);
  } finally {
    isLoadingActive = false;
  }
}

export function sdkGameplayStart(): void {
  if (!sdkInitialized || isGameplayActive || adInProgress) return;
  const sdk = getRawSdk();
  try {
    sdk?.game?.gameplayStart?.();
    isGameplayActive = true;
  } catch (err) {
    console.warn('[CrazyGamesSDK] gameplayStart error:', err);
  }
}

export function sdkGameplayStop(): void {
  if (!isGameplayActive) return;
  const sdk = getRawSdk();
  try {
    sdk?.game?.gameplayStop?.();
  } catch (err) {
    console.warn('[CrazyGamesSDK] gameplayStop error:', err);
  } finally {
    isGameplayActive = false;
  }
}

export function sdkHappytime(): void {
  if (!sdkInitialized) return;
  const sdk = getRawSdk();
  try {
    sdk?.game?.happytime?.();
  } catch (err) {
    console.warn('[CrazyGamesSDK] happytime error:', err);
  }
}

export function createCrazyGamesInviteLink(roomCode: string): string {
  const cleanCode = roomCode.trim().toUpperCase();
  const sdk = getRawSdk();

  if (sdkInitialized && typeof sdk?.game?.inviteLink === 'function') {
    try {
      const link = sdk.game.inviteLink({ room: cleanCode });
      if (link && link.trim().length > 0) {
        return link;
      }
    } catch (err) {
      console.warn('[CrazyGamesSDK] inviteLink fallback triggered:', err);
    }
  }

  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.searchParams.set('room', cleanCode);
    return url.toString();
  }

  return cleanCode;
}

export function showCrazyGamesInviteButton(roomCode: string): void {
  const cleanCode = roomCode.trim().toUpperCase();
  const sdk = getRawSdk();
  if (!sdkInitialized || typeof sdk?.game?.showInviteButton !== 'function') {
    return;
  }
  try {
    sdk.game.showInviteButton({ room: cleanCode });
  } catch (err) {
    console.warn('[CrazyGamesSDK] showInviteButton error:', err);
  }
}

export function hideCrazyGamesInviteButton(): void {
  const sdk = getRawSdk();
  if (!sdkInitialized || typeof sdk?.game?.hideInviteButton !== 'function') {
    return;
  }
  try {
    sdk.game.hideInviteButton();
  } catch (err) {
    console.warn('[CrazyGamesSDK] hideInviteButton error:', err);
  }
}

export function getCrazyGamesInviteRoomCode(): string | null {
  const sdk = getRawSdk();
  if (sdkInitialized && typeof sdk?.game?.getInviteParam === 'function') {
    try {
      const fromSdk =
        sdk.game.getInviteParam('room') ??
        sdk.game.getInviteParam('roomId') ??
        sdk.game.getInviteParam('code');
      if (fromSdk && fromSdk.trim().length > 0) {
        return fromSdk.trim().toUpperCase();
      }
    } catch (err) {
      console.warn('[CrazyGamesSDK] getInviteParam error:', err);
    }
  }

  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('room') ?? params.get('roomId') ?? params.get('code');
    if (fromQuery && fromQuery.trim().length > 0) {
      return fromQuery.trim().toUpperCase();
    }
  }

  return null;
}

export async function requestCrazyGamesAd(type: CrazyAdType): Promise<CrazyAdResult> {
  if (adInProgress) {
    return { completed: false, error: 'An ad is already playing.' };
  }

  // Block game UI interaction immediately when an ad is requested (CrazyGames Ads Policy)
  adInProgress = true;
  emitAdPauseState(true);

  await initCrazyGamesSdk();
  const sdk = getRawSdk();

  if (!sdkInitialized || typeof sdk?.ad?.requestAd !== 'function') {
    adInProgress = false;
    emitAdPauseState(false);

    if (import.meta.env.DEV) {
      return { completed: true };
    }
    return type === 'midgame'
      ? { completed: true }
      : { completed: false, error: 'Rewarded ad is currently unavailable.' };
  }

  const wasGameplayActive = isGameplayActive;

  return new Promise<CrazyAdResult>((resolve) => {
    let settled = false;

    const finalize = (result: CrazyAdResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      adInProgress = false;
      adMuted = false;
      emitMuteState();
      emitAdPauseState(false);

      if (wasGameplayActive) {
        sdkGameplayStart();
      }

      resolve(result);
    };

    const safetyTimer = window.setTimeout(() => {
      finalize({ completed: false, error: 'Ad request timed out.' });
    }, 90000);

    try {
      sdk.ad?.requestAd(type, {
        adStarted: () => {
          if (wasGameplayActive) {
            sdkGameplayStop();
          }
          // Mute game audio strictly when ad playback actually begins
          adMuted = true;
          emitMuteState();
        },
        adFinished: () => {
          finalize({ completed: true });
        },
        adError: (error: unknown) => {
          const message =
            typeof error === 'object' && error !== null && 'message' in error
              ? String((error as { message?: unknown }).message ?? 'Ad failed')
              : String(error ?? 'Ad failed');
          finalize({ completed: false, error: message });
        },
      });
    } catch (err) {
      finalize({
        completed: false,
        error: err instanceof Error ? err.message : 'Ad request failed',
      });
    }
  });
}

export function showMidgameAd(): Promise<CrazyAdResult> {
  return requestCrazyGamesAd('midgame');
}

export function showRewardedAd(): Promise<CrazyAdResult> {
  return requestCrazyGamesAd('rewarded');
}
