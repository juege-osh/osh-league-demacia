import type {
  AramMayhemAugmentDto,
  OpggAugmentRarity,
} from '@league-demacia/shared';
import { computed, ref, shallowRef } from 'vue';

import { getBridge } from '@/lib/bridge';

export type AugmentRarityFilter = OpggAugmentRarity | 'all';

const rarityOrder: Record<OpggAugmentRarity, number> = {
  prismatic: 0,
  gold: 1,
  silver: 2,
};

/** Queries the cached CommunityDragon augment catalog and filters it locally. */
export function useHextechAugmentQuery() {
  const augments = ref<AramMayhemAugmentDto[]>([]);
  const searchQuery = shallowRef('');
  const selectedAugmentId = shallowRef<number | null>(null);
  const rarityFilter = shallowRef<AugmentRarityFilter>('all');
  const isLoading = shallowRef(false);
  const errorMessage = shallowRef('');

  const selectedAugment = computed(
    () =>
      augments.value.find(
        (augment) => augment.id === selectedAugmentId.value,
      ) ?? null,
  );
  const visibleAugments = computed(() => {
    const keyword = searchQuery.value.trim().toLocaleLowerCase();

    return augments.value
      .filter(
        (augment) =>
          rarityFilter.value === 'all' || augment.rarity === rarityFilter.value,
      )
      .filter((augment) => {
        if (!keyword) {
          return true;
        }

        return [augment.name, augment.description, augment.key]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLocaleLowerCase().includes(keyword));
      })
      .sort((left, right) => {
        const rarityDifference =
          rarityOrder[left.rarity] - rarityOrder[right.rarity];
        return rarityDifference || left.name.localeCompare(right.name, 'zh-CN');
      });
  });
  const rarityCounts = computed<Record<OpggAugmentRarity, number>>(() => ({
    silver: augments.value.filter((augment) => augment.rarity === 'silver')
      .length,
    gold: augments.value.filter((augment) => augment.rarity === 'gold').length,
    prismatic: augments.value.filter(
      (augment) => augment.rarity === 'prismatic',
    ).length,
  }));

  async function loadAugments() {
    isLoading.value = true;
    errorMessage.value = '';

    try {
      const result = await getBridge().getAramMayhemAugmentCatalog();
      if (!result.ok) {
        errorMessage.value = '强化符文目录暂时不可用，请检查网络后重试。';
        return;
      }

      augments.value = result.data;
      selectedAugmentId.value = result.data[0]?.id ?? null;
    } catch {
      errorMessage.value = '无法连接强化符文数据源，请检查网络后重试。';
    } finally {
      isLoading.value = false;
    }
  }

  function selectAugment(augmentId: number) {
    selectedAugmentId.value = augmentId;
  }

  return {
    errorMessage,
    isLoading,
    loadAugments,
    rarityCounts,
    rarityFilter,
    searchQuery,
    selectAugment,
    selectedAugment,
    selectedAugmentId,
    visibleAugments,
  };
}
