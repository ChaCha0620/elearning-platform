<script setup>
import { onBeforeUnmount, ref } from 'vue'

const groups = [
  {
    title: '平台',
    links: [
      { label: '探索課程', to: { name: 'search' } },
      { label: '講師', to: { name: 'instructors' } },
      { label: '測驗入口', to: { name: 'home', query: { quiz: 1 } } },
      { label: '依缺口選課', to: { name: 'search', query: { by: 'gap' } } },
      { label: '完課獎勵', to: { name: 'achievements' } }
    ]
  },
  {
    title: '說明',
    links: [
      { label: '關於專案', to: { name: 'info', params: { slug: 'about' } } },
      { label: '使用指南', to: { name: 'info', params: { slug: 'guide' } } },
      { label: '使用條款', to: { name: 'info', params: { slug: 'terms' } } },
      { label: '隱私說明', to: { name: 'info', params: { slug: 'privacy' } } }
    ]
  }
]
const art = `${import.meta.env.BASE_URL}art/`

/* 名字的由來就是那隻說「你好，我吃一點」的貓：摸摸牠，牠會說話 */
const lines = ['你好，我吃一點。', '今天，學一點就好。', '一點一點，就會變容易。']
const said = ref('')
let next = 0
let timer
function pet() {
  said.value = lines[next++ % lines.length]
  clearTimeout(timer)
  timer = setTimeout(() => { said.value = '' }, 2800)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <footer class="site-footer no-print relative mt-32 rounded-t-[36px] bg-navy-deep px-6 text-white md:rounded-t-[56px] md:px-12">
    <!-- 白貓趴在頁尾上緣：偶爾眨眼，滑鼠靠近會探出頭，摸了會說話 -->
    <div class="absolute bottom-full right-[9%] -mb-[9px] w-[104px] md:-mb-[12px] md:w-[136px]">
      <button type="button" aria-label="摸摸貓" class="cat relative block w-full rounded-[32px]" :class="said && 'petted'" @click="pet">
        <img :src="`${art}k-peek.webp`" alt="" width="420" height="434" loading="lazy" draggable="false" class="w-full" />
        <img :src="`${art}k-blink.webp`" alt="" width="420" height="434" loading="lazy" draggable="false" class="blink absolute inset-0 w-full" />
      </button>
      <div role="status" class="pointer-events-none absolute bottom-[58%] right-[calc(100%+10px)]">
        <Transition name="say" mode="out-in"><p v-if="said" :key="said" class="say relative whitespace-nowrap rounded-[18px] bg-white px-4 py-3 font-display text-[15px] leading-none text-ink shadow-lg">{{ said }}</p></Transition>
      </div>
    </div>
    <div class="mx-auto w-full max-w-[1200px] pb-10 pt-14 md:pt-20">
      <div class="grid gap-x-10 gap-y-12 lg:grid-cols-[1.5fr_1fr_1fr]">
        <section>
          <p class="font-display text-[28px] leading-[1.45] md:text-[36px]">不是給你更多課，<br />而是幫你走對學習之路。</p>
          <router-link :to="{ name: 'home' }" aria-label="學易點首頁" class="mt-7 inline-flex items-center gap-3 font-display text-[22px]">
            <span class="grid size-12 place-items-center rounded-2xl bg-white"><img src="/image.png" alt="" class="h-9 w-auto" /></span>學易點.
          </router-link>
        </section>

        <nav v-for="g in groups" :key="g.title" :aria-label="g.title">
          <h2 class="mb-3 font-display text-[15px] text-sky">{{ g.title }}</h2>
          <ul class="grid gap-0.5 text-[16px] text-white/85 max-lg:grid-cols-2">
            <li v-for="l in g.links" :key="l.label"><router-link :to="l.to" class="inline-flex min-h-10 items-center transition-colors hover:text-white hover:underline">{{ l.label }}</router-link></li>
          </ul>
        </nav>
      </div>

      <div class="mt-12 flex flex-col gap-3 border-t border-white/15 pt-6 text-[14px] text-white/70 md:flex-row md:items-center">
        <p>© 2026 學易點. All rights reserved.</p>
        <p class="md:ml-auto">作品展示用途，課程、講師與金額皆為示範資料</p>
        <a href="https://github.com/ChaCha0620/elearning-platform" target="_blank" rel="noopener" class="inline-flex min-h-9 items-center gap-2 self-start text-white hover:underline md:ml-4"><AppIcon name="brand-github" class="text-[18px]" />原始碼</a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.cat { transition: transform 0.6s var(--ease-spring); }
.site-footer:hover .cat { transform: translateY(-4px) rotate(-3deg); }
.cat:active { transform: scale(0.96, 0.9); transition-duration: 0.12s; }

.blink { animation: blink 5.4s linear infinite; }
.petted .blink { animation: none; }
@keyframes blink { 0%, 95.5% { opacity: 0; } 96%, 98.6% { opacity: 1; } 99%, 100% { opacity: 0; } }

.say::after { content: ''; position: absolute; right: -6px; bottom: 12px; width: 14px; height: 14px; border-radius: 3px; background: #fff; transform: rotate(45deg); }
.say-enter-active { transition: opacity 0.18s ease, transform 0.36s var(--ease-spring); transform-origin: 100% 80%; }
.say-leave-active { transition: opacity 0.14s ease; }
.say-enter-from { opacity: 0; transform: scale(0.7); }
.say-leave-to { opacity: 0; }
</style>
