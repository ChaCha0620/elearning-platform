<script setup>
import { computed, ref } from 'vue'
import { domainGroups } from '../../data/domains.js'
import { priceRanges } from '../../utils/courseSearch.js'

/*
 * filters：{ level, price, domain, ready, fit }，值都來自網址。
 * mode：hall 只有領域、path 多了難易度、list 顯示全部條件。
 */
const props = defineProps({
  mode: { type: String, default: 'hall' },
  filters: { type: Object, required: true },
  hasPrefs: { type: Boolean, default: false },
  activeCount: { type: Number, default: 0 }
})
const emit = defineEmits(['change', 'clear'])

/* 只影響窄螢幕：桌面的側欄永遠展開 */
const open = ref(false)
const ALL = '全部'

const groups = computed(() => [
  props.mode !== 'hall' && { key: 'level', label: '難易度', options: [ALL, '基礎', '進階', '實戰'] },
  props.mode === 'list' && { key: 'price', label: '價格範圍', options: priceRanges.map((r) => r.label) }
].filter(Boolean))

/* 依自己的狀況再縮小範圍 */
const personal = computed(() => (props.mode !== 'list' ? [] : [
  props.hasPrefs && { key: 'fit', label: '適配度 60% 以上' },
  { key: 'ready', label: '先修都具備' }
].filter(Boolean)))

function pickDomain(name) {
  open.value = false
  emit('change', { domain: name })
}
const rowClass = 'flex min-h-[36px] w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] transition-all duration-200'
const boxClass = (on) => ['grid size-3.5 shrink-0 place-items-center rounded-[4px] border text-[8px]', on ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#C5CAD3] bg-white text-transparent']
</script>

<template>
  <aside aria-label="篩選" class="border-b border-[#E4E6EA] bg-white lg:fixed lg:left-0 lg:top-20 lg:z-20 lg:h-[calc(100vh-80px)] lg:w-[260px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
    <button type="button" :aria-expanded="open" @click="open = !open" class="flex min-h-12 w-full items-center justify-between px-4 text-[13px] font-semibold text-[#1B3A5C] lg:hidden">
      <span><i class="fa-solid fa-sliders mr-2"></i>{{ mode === 'hall' ? '選擇領域' : '篩選與領域' }}<span v-if="activeCount" class="ml-2 rounded-full bg-[#1B3A5C] px-2 py-0.5 text-[11px] text-white">{{ activeCount }}</span></span>
      <i class="fa-solid fa-chevron-down text-[11px] transition-transform" :class="open && 'rotate-180'"></i>
    </button>

    <div class="space-y-6 px-6 pb-8 pt-3 lg:block lg:pt-5" :class="!open && 'hidden'">
      <section v-if="groups.length">
        <div class="flex min-h-6 items-center justify-between">
          <h2 class="text-[11px] font-bold uppercase tracking-[1.2px] text-[#6E6E6E]">篩選條件</h2>
          <button v-if="activeCount" type="button" class="text-[12px] font-semibold text-[#2D5F97] hover:underline" @click="emit('clear')">清除 {{ activeCount }} 項</button>
        </div>
        <div v-for="g in groups" :key="g.key" class="mt-3 space-y-0.5" role="radiogroup" :aria-label="g.label">
          <p class="pb-1 text-xs font-semibold text-[#555]">{{ g.label }}</p>
          <button v-for="o in g.options" :key="o" type="button" role="radio" :aria-checked="filters[g.key] === o" @click="emit('change', { [g.key]: o })"
            :class="[rowClass, filters[g.key] === o ? 'bg-[#EEF2F7] font-semibold text-[#111]' : 'text-[#555] hover:bg-[#F8F9FA]']">
            <span :class="boxClass(filters[g.key] === o)" aria-hidden="true">✓</span>{{ o }}
          </button>
        </div>
        <div v-if="personal.length" class="mt-3 space-y-0.5">
          <p class="pb-1 text-xs font-semibold text-[#555]">適合度</p>
          <button v-for="p in personal" :key="p.key" type="button" role="checkbox" :aria-checked="filters[p.key]" @click="emit('change', { [p.key]: !filters[p.key] })"
            :class="[rowClass, filters[p.key] ? 'bg-[#EEF2F7] font-semibold text-[#111]' : 'text-[#555] hover:bg-[#F8F9FA]']">
            <span :class="boxClass(filters[p.key])" aria-hidden="true">✓</span>{{ p.label }}
          </button>
        </div>
      </section>

      <section>
        <h2 class="text-[11px] font-bold uppercase tracking-[1.2px] text-[#6E6E6E]">探索領域</h2>
        <nav aria-label="探索領域" class="mt-3 space-y-1.5">
          <!-- 全部（獨立於領域群組之上） -->
          <button type="button" :aria-current="filters.domain === ALL ? 'true' : undefined" @click="pickDomain(ALL)"
            :class="[rowClass, filters.domain === ALL ? 'bg-[#EEF2F7] font-semibold text-[#1B3A5C]' : 'text-[#555] hover:bg-[#F8F9FA]']">全部</button>

          <div v-for="group in domainGroups" :key="group.name">
            <div class="flex items-center gap-2.5 px-2.5 py-2">
              <span class="text-[12px] opacity-70">{{ group.icon }}</span>
              <div>
                <p class="text-[13px] font-bold leading-4 text-[#111]">{{ group.name }}</p>
                <p class="text-[11px] text-[#6E6E6E]">{{ group.en }}</p>
              </div>
            </div>
            <div class="ml-5 space-y-0.5">
              <button v-for="d in group.domains" :key="d.key" type="button" :aria-current="filters.domain === d.name ? 'true' : undefined" @click="pickDomain(d.name)"
                :class="[rowClass, 'whitespace-nowrap pr-1! tracking-[-0.1px]', filters.domain === d.name ? 'bg-[#EEF2F7] font-semibold text-[#1B3A5C]' : 'text-[#555] hover:bg-[#F8F9FA]']">{{ d.name }}</button>
            </div>
          </div>
        </nav>
      </section>
    </div>
  </aside>
</template>
