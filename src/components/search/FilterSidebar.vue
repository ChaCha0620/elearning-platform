<script setup>
import { computed, ref } from 'vue'
import { getDomain } from '../../data/learningPaths.js'

const props = defineProps({
  levels: { type: Array, default: () => [] },
  selectedLevel: { type: String, default: '全部' },
  domainGroups: { type: Array, default: () => [] },
  selectedDomain: { type: String, default: '全部' },
  priceRanges: { type: Array, default: () => [] },
  selectedPrice: { type: String, default: '全部' },
  /** 瀏覽大廳時只需要選領域，列出課程時才顯示程度與價格 */
  showFilters: { type: Boolean, default: false },
  hasFilters: { type: Boolean, default: false }
})
const emit = defineEmits(['update:selectedLevel', 'update:selectedDomain', 'update:selectedPrice', 'clear'])

/* 只影響窄螢幕：桌面的側欄永遠展開 */
const open = ref(false)
const summary = computed(() => [props.selectedDomain, ...(props.showFilters ? [props.selectedLevel, props.selectedPrice] : [])]
  .filter((v) => v !== '全部').map((v) => getDomain(v)?.label || v).join('、'))
</script>

<template>
  <aside
    class="border-b border-[#E4E6EA] bg-white lg:fixed lg:left-0 lg:top-20 lg:z-20 lg:h-[calc(100vh-80px)] lg:w-[260px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
    <button type="button" :aria-expanded="open" @click="open = !open"
      class="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-[14px] font-semibold text-[#1B3A5C] lg:hidden">
      <span class="truncate"><i class="fa-solid fa-sliders mr-2"></i>{{ showFilters ? '篩選' : '選擇領域' }}<span
          v-if="summary" class="font-normal text-[#555]">：{{ summary }}</span></span>
      <i class="fa-solid fa-chevron-down text-[11px] transition-transform" :class="open && 'rotate-180'"></i>
    </button>

    <div class="space-y-7 px-4 pb-6 lg:block lg:px-5 lg:pt-6" :class="!open && 'hidden'">
      <template v-if="showFilters">
        <fieldset>
          <div class="flex items-center justify-between px-2.5">
            <legend class="contents text-[13px] font-bold text-[#111]">程度</legend>
            <button v-if="hasFilters" type="button" class="text-[13px] font-semibold text-[#3672B5] hover:underline" @click="emit('clear')">清除篩選</button>
          </div>
          <div class="mt-2 grid grid-cols-4 gap-1 rounded-[10px] bg-[#EEF1F5] p-1">
            <button v-for="level in levels" :key="level" type="button" :aria-pressed="selectedLevel === level"
              class="rounded-[7px] py-1.5 text-[13px] font-semibold transition-colors"
              :class="selectedLevel === level ? 'bg-white text-[#111] shadow-sm' : 'text-[#555] hover:text-[#111]'"
              @click="emit('update:selectedLevel', level)">{{ level }}</button>
          </div>
        </fieldset>
        <fieldset>
          <legend class="px-2.5 text-[13px] font-bold text-[#111]">價格</legend>
          <label v-for="range in priceRanges" :key="range.label"
            class="mt-0.5 flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[14px] text-[#444] transition-colors hover:bg-[#F3F5F8]">
            <input type="radio" name="price" :checked="selectedPrice === range.label" class="size-4 accent-[#3672B5]"
              @change="emit('update:selectedPrice', range.label)" />{{ range.label }}
          </label>
        </fieldset>
      </template>

      <nav aria-label="探索領域">
        <button type="button" class="domain" :class="{ on: selectedDomain === '全部' }" :aria-pressed="selectedDomain === '全部'"
          @click="open = false; emit('update:selectedDomain', '全部')">{{ showFilters ? '所有領域' : '課程大廳' }}</button>
        <div v-for="group in domainGroups" :key="group.name" class="mt-4">
          <p class="px-2.5 pb-1 text-[13px] font-bold text-[#111]">{{ group.name }}</p>
          <button v-for="item in group.items" :key="item" type="button" class="domain" :class="{ on: selectedDomain === item }"
            :aria-pressed="selectedDomain === item" @click="open = false; emit('update:selectedDomain', item)">
            <i :class="getDomain(item).icon" class="w-4 text-center text-[13px]" :style="{ color: getDomain(item).color }"></i>{{ getDomain(item).label }}
          </button>
        </div>
      </nav>
    </div>
  </aside>
</template>

<style scoped>
.domain { display: flex; width: 100%; align-items: center; gap: 10px; border-radius: 8px; padding: 8px 10px; text-align: left; font-size: 14px; color: #444; transition: background-color .15s; }
.domain:hover { background: #f3f5f8; }
.domain.on { background: #e8eff7; font-weight: 700; color: #1b3a5c; }
</style>
