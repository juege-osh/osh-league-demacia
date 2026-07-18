import type {
  LeagueProfileCustomizationDto,
  LeagueProfileCustomizationPatchDto,
  Result,
  ClientToolActionResultDto,
} from '@league-demacia/shared';
import { onMounted, readonly, ref, shallowRef } from 'vue';

import { getBridge } from '@/lib/bridge';

type ClientAction = () => Promise<Result<ClientToolActionResultDto>>;

export function useProfileCustomization() {
  const profile = ref<LeagueProfileCustomizationDto | null>(null);
  const errorMessage = shallowRef('');
  const isLoading = shallowRef(true);
  const pendingAction = shallowRef<string | null>(null);

  async function load() {
    isLoading.value = true;
    errorMessage.value = '';

    try {
      const result = await getBridge().getProfileCustomization();
      if (result.ok) {
        profile.value = result.data;
      } else {
        errorMessage.value = result.error.message;
      }
    } catch (error) {
      errorMessage.value = getErrorMessage(error);
    } finally {
      isLoading.value = false;
    }
  }

  async function update(
    action: string,
    patch: LeagueProfileCustomizationPatchDto,
  ) {
    pendingAction.value = action;
    errorMessage.value = '';

    try {
      const result = await getBridge().updateProfileCustomization(patch);
      if (result.ok) {
        profile.value = result.data;
        return true;
      }

      errorMessage.value = result.error.message;
      return false;
    } catch (error) {
      errorMessage.value = getErrorMessage(error);
      return false;
    } finally {
      pendingAction.value = null;
    }
  }

  async function clearChallengeTokens() {
    return runClientAction('challengeTokens', () =>
      getBridge().clearProfileChallengeTokens(),
    );
  }

  async function clearProfileBorder() {
    return runClientAction('profileBorder', () =>
      getBridge().clearProfileBorder(),
    );
  }

  async function runClientAction(action: string, operation: ClientAction) {
    pendingAction.value = action;
    errorMessage.value = '';

    try {
      const result = await operation();
      if (result.ok) {
        return true;
      }

      errorMessage.value = result.error.message;
      return false;
    } catch (error) {
      errorMessage.value = getErrorMessage(error);
      return false;
    } finally {
      pendingAction.value = null;
    }
  }

  onMounted(load);

  return {
    clearChallengeTokens,
    clearProfileBorder,
    errorMessage: readonly(errorMessage),
    isLoading: readonly(isLoading),
    load,
    pendingAction: readonly(pendingAction),
    profile: readonly(profile),
    update,
  };
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : '个人主页设置暂时不可用。';
}
