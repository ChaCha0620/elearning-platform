<script setup>
import { computed, ref } from 'vue'
import DomainIcon from '../common/DomainIcon.vue'
import LevelDots from '../common/LevelDots.vue'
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
const rowClass = 'flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[15px] transition-colors duration-200'
const rowOn = 'bg-brand-soft font-semibold text-ink'
const rowOff = 'text-body hover:bg-page hover:text-ink'
</script>

<template>
  <!-- 大廳的內容就是六個領域，窄螢幕不再放一份一樣的選單 -->
  <div class="max-lg:mb-5 max-lg:rounded-2xl max-lg:bg-white max-lg:shadow-sm" :class="mode === 'hall' && 'max-lg:hidden'">
    <button type="button" :aria-expanded="open" class="flex min-h-[52px] w-full items-center justify-between px-5 font-display text-[16px] text-ink lg:hidden" @click="open = !open">
      <span class="flex items-center gap-2"><AppIcon name="sliders-horizontal" class="text-[18px] text-brand" />篩選與領域<span v-if="activeCount" class="grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1.5 text-[13px] text-white">{{ activeCount }}</span></span>
      <AppIcon name="caret-down" class="text-[14px] transition-transform duration-300" :class="open && 'rotate-180'" />
    </button>

    <div class="space-y-7 px-3 pb-5 lg:block lg:py-5" :class="!open && 'hidden'">
      <section v-if="groups.length">
        <div class="flex min-h-9 items-center justify-between px-3">
          <h2 class="text-[15px] text-ink">篩選條件</h2>
          <button v-if="activeCount" type="button" class="min-h-9 text-[14px] font-semibold text-brand-deep hover:underline" @click="emit('clear')">清除 {{ activeCount }} 項</button>
        </div>
        <div v-for="g in groups" :key="g.key" class="mt-2" role="radiogroup" :aria-label="g.label">
          <p class="px-3 pb-1 text-[13px] text-mute">{{ g.label }}</p>
          <button v-for="o in g.options" :key="o" type="button" role="radio" :aria-checked="filters[g.key] === o" :class="[rowClass, filters[g.key] === o ? rowOn : rowOff]" @click="emit('change', { [g.key]: o })">
            <span class="grid size-[18px] shrink-0 place-items-center rounded-full border-2 transition-colors" :class="filters[g.key] === o ? 'border-brand' : 'border-line-strong'"><span class="size-2 rounded-full bg-brand transition-transform duration-300 ease-(--ease-spring)" :class="filters[g.key] !== o && 'scale-0'"></span></span>{{ o }}
            <LevelDots v-if="g.key === 'level' && o !== ALL" :level="o" class="ml-auto text-brand" />
          </button>
        </div>
        <div v-if="personal.length" class="mt-4">
          <p class="px-3 pb-1 text-[13px] text-mute">適合度</p>
          <button v-for="p in personal" :key="p.key" type="button" role="checkbox" :aria-checked="filters[p.key]" :class="[rowClass, filters[p.key] ? rowOn : rowOff]" @click="emit('change', { [p.key]: !filters[p.key] })">
            <span class="grid size-[18px] shrink-0 place-items-center rounded-[6px] border-2 text-[10px] text-white transition-colors" :class="filters[p.key] ? 'border-brand bg-brand' : 'border-line-strong'"><AppIcon v-if="filters[p.key]" name="check" /></span>{{ p.label }}
          </button>
        </div>
      </section>

      <section>
        <h2 class="px-3 text-[15px] text-ink">探索領域</h2>
        <nav aria-label="探索領域" class="mt-2">
          <!-- 全部（獨立於領域群組之上） -->
          <button type="button" :aria-current="filters.domain === ALL ? 'true' : undefined" :class="[rowClass, filters.domain === ALL ? rowOn : rowOff]" @click="pickDomain(ALL)"><AppIcon name="stack-duotone" class="text-[22px] text-brand" />全部</button>
          <div v-for="group in domainGroups" :key="group.name" class="mt-4">
            <p class="px-3 pb-1 text-[13px] text-mute">{{ group.name }} <span lang="en">{{ group.en }}</span></p>
            <button v-for="d in group.domains" :key="d.key" type="button" :aria-current="filters.domain === d.name ? 'true' : undefined"
              :class="[rowClass, 'group/d', filters.domain === d.name ? 'font-display text-ink' : rowOff]" :style="filters.domain === d.name ? { background: d.theme.light } : {}" @click="pickDomain(d.name)">
              <DomainIcon :domain="d.key" class="-my-1 -ml-1 size-9 transition-transform duration-300 ease-(--ease-spring) group-hover/d:scale-115" />{{ d.label }}
            </button>
          </div>
        </nav>
      </section>
    </div>
  </div>
</template>
