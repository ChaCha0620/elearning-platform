<script setup>
import DotCat from './DotCat.vue'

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
</script>

<template>
  <footer class="site-footer no-print relative mt-32 rounded-t-[36px] bg-navy-deep px-6 text-white md:rounded-t-[56px] md:px-12">
    <!-- 名字的由來「你好，我吃一點」：筷子貓坐在頁尾上緣，按一下就吃掉一點 -->
    <DotCat class="feeder absolute bottom-full right-[7%] -mb-[10px] w-[132px] md:-mb-[14px] md:w-[172px]" />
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
.feeder { --right: 24%; --top: -48px; transition: transform 0.6s var(--ease-spring); }
.site-footer:hover .feeder { transform: translateY(-4px) rotate(-2deg); }
/* 畫面矮的筆電：頁面捲到底時，貓和話都不能被上方的導覽列蓋住 */
@media (min-width: 768px) and (max-height: 780px) { .feeder { --right: 97%; --top: 2px; width: 118px; } }
</style>
