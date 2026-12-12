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

interface CrazyGamesGameModule {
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
}

interface CrazyGamesAdModule {
  requestAd: (type: CrazyAdType, callbacks?: CrazyGamesAdCallbacks) => void;
}

interface CrazyGamesSdkV3 {
  environment?: 'crazygames' | 'local' | 'disabled' | string;
  init: () => Promise<void>;
  game?: CrazyGamesGameModule;
  ad?: CrazyGamesAdModule;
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
  try {
    return window.CrazyGames?.SDK ?? null;
  } catch {
    return null;
  }
}

function isSdkEnvironmentEnabled(sdk: CrazyGamesSdkV3 | null): boolean {
  if (!sdk) return false;
  try {
    return sdk.environment !== 'disabled';
  } catch {
    return false;
  }
}

function getSdkGame(sdk: CrazyGamesSdkV3 | null): CrazyGamesGameModule | null {
  if (!sdkInitialized || !isSdkEnvironmentEnabled(sdk)) {
    return null;
  }
  try {
    return sdk?.game ?? null;
  } catch {
    return null;
  }
}

function getSdkAd(sdk: CrazyGamesSdkV3 | null): CrazyGamesAdModule | null {
  if (!sdkInitialized || !isSdkEnvironmentEnabled(sdk)) {
    return null;
  }
  try {
    return sdk?.ad ?? null;
  } catch {
    return null;
  }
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
  try {
    const game = getSdkGame(getRawSdk());
    if (game?.settings && typeof game.settings.disableChat === 'boolean') {
      return game.settings.disableChat;
    }
  } catch {
    // Fallback safely when SDK is disabled on non-CrazyGames domains
  }
  return chatDisabled;
}

export function isCrazyGamesInstantMultiplayer(): boolean {
  try {
    const game = getSdkGame(getRawSdk());
    return Boolean(game?.isInstantMultiplayer);
  } catch {
    return false;
  }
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
    if (!sdk || typeof sdk.init !== 'function' || !isSdkEnvironmentEnabled(sdk)) {
      return false;
    }

    try {
      await sdk.init();

      // Re-check environment after init(); non-CrazyGames / non-localhost domains report 'disabled'
      if (!isSdkEnvironmentEnabled(sdk)) {
        sdkInitialized = false;
        loadingRequestedBeforeInit = false;
        loadingStoppedBeforeInit = false;
        return false;
      }

      sdkInitialized = true;
      const game = getSdkGame(sdk);

      if (game?.settings) {
        if (typeof game.settings.muteAudio === 'boolean') {
          portalMuted = game.settings.muteAudio;
          emitMuteState();
        }
        if (typeof game.settings.disableChat === 'boolean') {
          chatDisabled = game.settings.disableChat;
          emitChatDisabledState();
        }
      }

      if (typeof game?.addSettingsChangeListener === 'function') {
        game.addSettingsChangeListener((key: string, value: unknown) => {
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
          game?.loadingStart?.();
          isLoadingActive = true;
          if (loadingStoppedBeforeInit) {
            loadingStoppedBeforeInit = false;
            game?.loadingStop?.();
            isLoadingActive = false;
          }
        } catch (err) {
          console.warn('[CrazyGamesSDK] Deferred loading lifecycle error:', err);
          isLoadingActive = false;
        }
      }

      return true;
    } catch (err) {
      sdkInitialized = false;
      loadingRequestedBeforeInit = false;
      loadingStoppedBeforeInit = false;
      console.warn('[CrazyGamesSDK] Init skipped/failed (safe fallback active):', err);
      return false;
    }
  })();

  return initPromise;
}

export function sdkLoadingStart(): void {
  if (isLoadingActive) return;
  if (!sdkInitialized) {
    if (isSdkEnvironmentEnabled(getRawSdk())) {
      loadingRequestedBeforeInit = true;
      loadingStoppedBeforeInit = false;
    }
    return;
  }

  try {
    const game = getSdkGame(getRawSdk());
    if (!game) return;
    game.loadingStart?.();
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
  try {
    const game = getSdkGame(getRawSdk());
    game?.loadingStop?.();
  } catch (err) {
    console.warn('[CrazyGamesSDK] loadingStop error:', err);
  } finally {
    isLoadingActive = false;
  }
}

export function sdkGameplayStart(): void {
  if (!sdkInitialized || isGameplayActive || adInProgress) return;
  try {
    const game = getSdkGame(getRawSdk());
    if (!game) return;
    game.gameplayStart?.();
    isGameplayActive = true;
  } catch (err) {
    console.warn('[CrazyGamesSDK] gameplayStart error:', err);
  }
}

export function sdkGameplayStop(): void {
  if (!isGameplayActive) return;
  try {
    const game = getSdkGame(getRawSdk());
    game?.gameplayStop?.();
  } catch (err) {
    console.warn('[CrazyGamesSDK] gameplayStop error:', err);
  } finally {
    isGameplayActive = false;
  }
}

export function sdkHappytime(): void {
  if (!sdkInitialized) return;
  try {
    const game = getSdkGame(getRawSdk());
    game?.happytime?.();
  } catch (err) {
    console.warn('[CrazyGamesSDK] happytime error:', err);
  }
}

export function createCrazyGamesInviteLink(roomCode: string): string {
  const cleanCode = roomCode.trim().toUpperCase();

  try {
    const game = getSdkGame(getRawSdk());
    if (typeof game?.inviteLink === 'function') {
      const link = game.inviteLink({ room: cleanCode });
      if (link && link.trim().length > 0) {
        return link;
      }
    }
  } catch (err) {
    console.warn('[CrazyGamesSDK] inviteLink fallback triggered:', err);
  }

  if (typeof window !== 'undefined') {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', cleanCode);
      return url.toString();
    } catch {
      return cleanCode;
    }
  }

  return cleanCode;
}

export function showCrazyGamesInviteButton(roomCode: string): void {
  const cleanCode = roomCode.trim().toUpperCase();
  try {
    const game = getSdkGame(getRawSdk());
    if (typeof game?.showInviteButton === 'function') {
      game.showInviteButton({ room: cleanCode });
    }
  } catch (err) {
    console.warn('[CrazyGamesSDK] showInviteButton error:', err);
  }
}

export function hideCrazyGamesInviteButton(): void {
  try {
    const game = getSdkGame(getRawSdk());
    if (typeof game?.hideInviteButton === 'function') {
      game.hideInviteButton();
    }
  } catch (err) {
    console.warn('[CrazyGamesSDK] hideInviteButton error:', err);
  }
}

export function getCrazyGamesInviteRoomCode(): string | null {
  try {
    const game = getSdkGame(getRawSdk());
    if (typeof game?.getInviteParam === 'function') {
      const fromSdk =
        game.getInviteParam('room') ??
        game.getInviteParam('roomId') ??
        game.getInviteParam('code');
      if (fromSdk && fromSdk.trim().length > 0) {
        return fromSdk.trim().toUpperCase();
      }
    }
  } catch (err) {
    console.warn('[CrazyGamesSDK] getInviteParam error:', err);
  }

  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get('room') ?? params.get('roomId') ?? params.get('code');
      if (fromQuery && fromQuery.trim().length > 0) {
        return fromQuery.trim().toUpperCase();
      }
    } catch {
      return null;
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
  const adApi = getSdkAd(getRawSdk());

  if (!sdkInitialized || typeof adApi?.requestAd !== 'function') {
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
      adApi.requestAd(type, {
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
