<script setup>
import { computed, ref } from 'vue'
import LineBadge from '../common/LineBadge.vue'
import { domains, getDomain } from '../../data/learningPaths.js'

const props = defineProps({
  levels: { type: Array, default: () => [] },
  selectedLevel: { type: String, default: '全部' },
  selectedDomain: { type: String, default: '全部' },
  priceRanges: { type: Array, default: () => [] },
  selectedPrice: { type: String, default: '全部' },
  hasFilters: { type: Boolean, default: false }
})
const emit = defineEmits(['update:selectedLevel', 'update:selectedDomain', 'update:selectedPrice', 'clear'])

/* 只影響窄螢幕：桌面的側欄永遠展開 */
const open = ref(false)
const summary = computed(() => [props.selectedDomain, props.selectedLevel, props.selectedPrice]
  .filter((v) => v !== '全部').map((v) => getDomain(v)?.label || v).join('、'))
</script>

<template>
  <aside aria-label="篩選" class="lg:sticky lg:top-24 lg:self-start">
    <button type="button" :aria-expanded="open" class="btn btn-ghost w-full !justify-between lg:hidden" @click="open = !open">
      <span class="truncate">篩選<span v-if="summary" class="font-normal">：{{ summary }}</span></span>
      <i class="fa-solid fa-chevron-down text-note transition-transform duration-150" :class="open && 'rotate-180'"></i>
    </button>

    <div class="space-y-8 max-lg:mt-4 max-lg:rounded-xl max-lg:bg-paper max-lg:p-5 lg:block" :class="!open && 'hidden'">
      <fieldset>
        <legend class="font-title font-bold">領域</legend>
        <div class="mt-2 grid gap-0.5 max-lg:grid-cols-2">
          <button v-for="d in domains" :key="d.domain" type="button" class="domain" :aria-pressed="selectedDomain === d.domain"
            @click="emit('update:selectedDomain', selectedDomain === d.domain ? '全部' : d.domain)"><LineBadge :line="d" :size="26" />{{ d.label }}</button>
        </div>
      </fieldset>
      <fieldset>
        <legend class="font-title font-bold">程度</legend>
        <label v-for="level in levels" :key="level" class="option"><input type="radio" name="level" :checked="selectedLevel === level" @change="emit('update:selectedLevel', level)" />{{ level }}</label>
      </fieldset>
      <fieldset>
        <legend class="font-title font-bold">價格</legend>
        <label v-for="range in priceRanges" :key="range.label" class="option"><input type="radio" name="price" :checked="selectedPrice === range.label" @change="emit('update:selectedPrice', range.label)" />{{ range.label }}</label>
      </fieldset>
      <button v-if="hasFilters" type="button" class="link" @click="emit('clear')">清除篩選</button>
    </div>
  </aside>
</template>

<style scoped>
.domain, .option { display: flex; min-height: 40px; cursor: pointer; align-items: center; gap: 10px; border-radius: 8px; text-align: left; }
.domain { margin-inline: -8px; padding: 4px 8px; transition: background-color .15s; }
.domain:hover { background: var(--color-paper); }
.domain[aria-pressed='true'] { background: var(--color-sun-soft); font-weight: 700; }
.option { min-height: 36px; }
.option:first-of-type { margin-top: 6px; }
.option input { width: 18px; height: 18px; }
</style>
