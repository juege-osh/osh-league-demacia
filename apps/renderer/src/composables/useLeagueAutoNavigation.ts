import { computed, onBeforeUnmount, onMounted } from 'vue';
import type {
  CurrentSummonerDto,
  LeagueClientEventDto,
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
  bridge: Pick<LeagueDemaciaBridge, 'subscribeLeagueEvents'>;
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
  let subscription: { unsubscribe: () => void } | null = null;
  let fallbackTimer: number | undefined;
  let isStarted = false;

  async function start() {
    if (isStarted) {
      return;
    }

    isStarted = true;
    await options.refreshConnection();
    await handleCareerNavigation();
    const subscriptionResult = await options.bridge.subscribeLeagueEvents(handleLeagueEvent);
    if (subscriptionResult.ok) {
      subscription = subscriptionResult.data;
      return;
    }

    fallbackTimer = window.setInterval(() => {
      void refreshFallbackAutomationContext();
    }, 5000);
  }

  function stop() {
    subscription?.unsubscribe();
    subscription = null;
    if (fallbackTimer) {
      window.clearInterval(fallbackTimer);
      fallbackTimer = undefined;
    }
    isStarted = false;
  }

  function handleLeagueEvent(event: LeagueClientEventDto) {
    if (event.type === 'gameflow-phase' && event.phase !== 'ChampSelect') {
      visitedChampionKeys.clear();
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

  return {
    start,
    stop,
  };
}
