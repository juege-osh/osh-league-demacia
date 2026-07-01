import { computed, onBeforeUnmount, onMounted } from 'vue';
import type {
  CurrentSummonerDto,
  LeagueClientEventDto,
  LeagueClientProcessEventDto,
  LiveGameInfoDto,
  Result,
} from '@league-demacia/shared';
import type { Router } from 'vue-router';

import {
  resolveCareerNavigation,
  resolveOpggNavigation,
} from '@/composables/leagueAutoNavigation';
import { getBridge, type LeagueDemaciaBridge } from '@/lib/bridge';
import { useLeagueStore } from '@/stores/league';

interface LeagueAutoNavigationControllerOptions {
  bridge: Pick<
    LeagueDemaciaBridge,
    'subscribeLeagueClientProcessEvents' | 'subscribeLeagueEvents'
  >;
  currentSummoner: () => CurrentSummonerDto | null;
  hydrateCareer: () => Promise<void>;
  refreshConnection: () => Promise<void>;
  router: Router;
  setLiveGameInfoResult: (result: Result<LiveGameInfoDto>) => void;
}

export function useLeagueAutoNavigation(router: Router) {
  const leagueStore = useLeagueStore();
  const currentSummoner = computed(() =>
    leagueStore.currentSummonerResult?.ok ? leagueStore.currentSummonerResult.data : null,
  );
  const controller = createLeagueAutoNavigationController({
    bridge: getBridge(),
    currentSummoner: () => currentSummoner.value,
    hydrateCareer: () => leagueStore.hydrate(),
    refreshConnection: () => leagueStore.refreshConnection(),
    router,
    setLiveGameInfoResult: (result) => {
      leagueStore.liveGameInfoResult = result;
    },
  });

  onMounted(() => {
    void controller.start();
  });

  onBeforeUnmount(() => {
    controller.stop();
  });
}

export function createLeagueAutoNavigationController(
  options: LeagueAutoNavigationControllerOptions,
) {
  const visitedCareerPuuids = new Set<string>();
  const visitedChampionKeys = new Set<string>();
  let hasOpenedOpggListForChampSelect = false;
  let subscription: { unsubscribe: () => void } | null = null;
  let processSubscription: { unsubscribe: () => void } | null = null;
  let fallbackTimer: number | undefined;
  let isStarted = false;

  async function start() {
    if (isStarted) {
      return;
    }

    isStarted = true;
    await options.refreshConnection();
    await handleCareerNavigation();
    await subscribeToLeagueClientProcessEvents();
    const hasLeagueEventSubscription = await subscribeToLeagueEvents();
    if (!hasLeagueEventSubscription) {
      startFallbackTimer();
    }
  }

  function stop() {
    subscription?.unsubscribe();
    subscription = null;
    processSubscription?.unsubscribe();
    processSubscription = null;
    stopFallbackTimer();
    isStarted = false;
  }

  async function subscribeToLeagueClientProcessEvents() {
    if (!options.bridge.subscribeLeagueClientProcessEvents) {
      return;
    }

    const subscriptionResult =
      await options.bridge.subscribeLeagueClientProcessEvents(
        handleLeagueClientProcessEvent,
      );
    if (subscriptionResult.ok) {
      processSubscription = subscriptionResult.data;
    }
  }

  async function subscribeToLeagueEvents() {
    subscription?.unsubscribe();
    subscription = null;

    const subscriptionResult =
      await options.bridge.subscribeLeagueEvents(handleLeagueEvent);
    if (subscriptionResult.ok) {
      subscription = subscriptionResult.data;
      stopFallbackTimer();
      return true;
    }

    return false;
  }

  function handleLeagueClientProcessEvent(event: LeagueClientProcessEventDto) {
    if (event.type === 'ended') {
      subscription?.unsubscribe();
      subscription = null;
      options.setLiveGameInfoResult({
        ok: false,
        error: {
          code: 'LEAGUE_CLIENT_OFFLINE',
          message: '等待客户端连接中',
        },
      });
      void options.refreshConnection();
      return;
    }

    void refreshConnectedClientContext();
  }

  function handleLeagueEvent(event: LeagueClientEventDto) {
    if (event.type === 'gameflow-phase') {
      if (event.phase !== 'ChampSelect') {
        visitedChampionKeys.clear();
        hasOpenedOpggListForChampSelect = false;
        return;
      }

      void handleOpggListNavigation();
      return;
    }

    if (event.type !== 'champ-select-session' || !event.liveGameInfo) {
      return;
    }

    options.setLiveGameInfoResult({
      data: event.liveGameInfo,
      ok: true,
    });
    void handleOpggNavigation(event.liveGameInfo);
  }

  async function handleOpggListNavigation() {
    if (hasOpenedOpggListForChampSelect) {
      return;
    }

    hasOpenedOpggListForChampSelect = true;
    const currentRoute = options.router.currentRoute.value;
    const currentView = currentRoute.query.view;
    if (
      currentRoute.path === '/opgg' &&
      currentView === 'detail'
    ) {
      return;
    }

    await options.router.push({
      path: '/opgg',
      query: {
        source: 'champ-select',
        view: 'list',
      },
    });
  }

  async function handleCareerNavigation() {
    const decision = resolveCareerNavigation(
      { message: 'connected', state: 'auth-ready' },
      options.currentSummoner(),
      visitedCareerPuuids,
    );

    if (!decision) {
      return;
    }

    visitedCareerPuuids.add(decision.puuid);
    await options.hydrateCareer();

    if (options.router.currentRoute.value.path !== '/career') {
      await options.router.push({ path: '/career' });
    }
  }

  async function handleOpggNavigation(liveInfo: LiveGameInfoDto) {
    const decision = resolveOpggNavigation(
      liveInfo,
      options.currentSummoner(),
      visitedChampionKeys,
    );

    if (!decision) {
      return;
    }

    visitedChampionKeys.add(decision.selectionKey);
    await options.router.push({
      path: '/opgg',
      query: {
        championId: String(decision.championId),
        mode: decision.mode,
        position: decision.position,
        source: 'champ-select',
        view: 'detail',
      },
    });
  }

  async function refreshFallbackAutomationContext() {
    await options.refreshConnection();
    await handleCareerNavigation();
  }

  async function refreshConnectedClientContext() {
    await options.refreshConnection();
    await handleCareerNavigation();
    const hasLeagueEventSubscription = await subscribeToLeagueEvents();
    if (!hasLeagueEventSubscription) {
      startFallbackTimer();
    }
  }

  function startFallbackTimer() {
    if (fallbackTimer) {
      return;
    }

    fallbackTimer = window.setInterval(() => {
      void refreshFallbackAutomationContext();
    }, 5000);
  }

  function stopFallbackTimer() {
    if (!fallbackTimer) {
      return;
    }

    window.clearInterval(fallbackTimer);
    fallbackTimer = undefined;
  }

  return {
    start,
    stop,
  };
}
