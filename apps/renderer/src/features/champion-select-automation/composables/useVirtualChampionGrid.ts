import type { LeagueChampionOptionDto } from '@league-demacia/shared';
import {
  computed,
  onMounted,
  onUnmounted,
  shallowRef,
  useTemplateRef,
  watch,
  type ComputedRef,
} from 'vue';

const GRID_TILE_SIZE = 48;
const GRID_GAP = 8;
const GRID_HEIGHT = 380;
const GRID_OVERSCAN_ROWS = 2;
const GRID_HORIZONTAL_PADDING = 4;

/**
 * Limits the champion catalog to the rows around the current scroll position.
 * Fixed tile dimensions keep row offsets stable while the catalog is filtered.
 */
export function useVirtualChampionGrid(
  champions: ComputedRef<LeagueChampionOptionDto[]>,
) {
  const catalogGrid = useTemplateRef<HTMLDivElement>('catalogGrid');
  const scrollTop = shallowRef(0);
  const columnCount = shallowRef(1);
  let resizeObserver: ResizeObserver | undefined;

  const rowCount = computed(() =>
    Math.ceil(champions.value.length / columnCount.value),
  );
  const startRow = computed(() =>
    Math.max(
      0,
      Math.floor(scrollTop.value / (GRID_TILE_SIZE + GRID_GAP)) -
        GRID_OVERSCAN_ROWS,
    ),
  );
  const endRow = computed(() =>
    Math.min(
      rowCount.value,
      Math.ceil((scrollTop.value + GRID_HEIGHT) / (GRID_TILE_SIZE + GRID_GAP)) +
        GRID_OVERSCAN_ROWS,
    ),
  );
  const visibleChampions = computed(() => {
    const startIndex = startRow.value * columnCount.value;
    const endIndex = endRow.value * columnCount.value;
    return champions.value.slice(startIndex, endIndex);
  });
  const spacerStyle = computed(() => ({
    height: `${rowCount.value * (GRID_TILE_SIZE + GRID_GAP)}px`,
  }));
  const itemsStyle = computed(() => ({
    '--catalog-columns': String(columnCount.value),
    transform: `translateY(${startRow.value * (GRID_TILE_SIZE + GRID_GAP)}px)`,
  }));

  function updateColumnCount() {
    const gridWidth = catalogGrid.value?.clientWidth ?? 0;
    const availableWidth = Math.max(0, gridWidth - GRID_HORIZONTAL_PADDING);
    columnCount.value = Math.max(
      1,
      Math.floor((availableWidth + GRID_GAP) / (GRID_TILE_SIZE + GRID_GAP)),
    );
  }

  function handleScroll(event: Event) {
    scrollTop.value = (event.currentTarget as HTMLDivElement).scrollTop;
  }

  function resetScroll() {
    scrollTop.value = 0;
    catalogGrid.value?.scrollTo({ top: 0 });
  }

  onMounted(() => {
    updateColumnCount();

    if (typeof ResizeObserver === 'undefined' || !catalogGrid.value) {
      return;
    }

    resizeObserver = new ResizeObserver(updateColumnCount);
    resizeObserver.observe(catalogGrid.value);
  });

  onUnmounted(() => resizeObserver?.disconnect());
  watch(champions, resetScroll, { flush: 'post' });

  return {
    catalogGrid,
    handleScroll,
    itemsStyle,
    spacerStyle,
    visibleChampions,
  };
}
