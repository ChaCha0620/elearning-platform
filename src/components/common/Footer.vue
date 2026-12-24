<script setup>
const groups = [
  {
    title: '平台',
    links: [
      { label: '探索課程', to: { name: 'search' } },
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
  <footer class="border-t border-[#E4E6EA] bg-[#F8F9FA]">
    <div class="mx-auto w-full max-w-[1200px] px-6 py-10 md:px-12 md:py-14 lg:px-20">
      <div class="grid grid-cols-2 gap-10 border-b border-[#E4E6EA] pb-10 md:grid-cols-[1.2fr_1fr_1fr] md:justify-items-center md:pb-12">
        <section class="space-y-4 max-md:col-span-2">
          <p class="flex items-center gap-2 text-[28px] font-extrabold tracking-[-0.72px] text-[#111]">
            <img src="/image.png" alt="" class="h-10 w-auto" /><span>學易點<span class="text-[#1B3A5C]">.</span></span>
          </p>
          <p class="max-w-[260px] text-[13px] leading-[22px] text-[#666]">資訊與設計人才的進修與轉職導航平台。精準、專屬、高效。</p>
          <a href="https://github.com/ChaCha0620/elearning-platform" target="_blank" rel="noopener"
            class="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#E4E6EA] px-3 text-[12px] text-[#555] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"><i class="fa-brands fa-github text-[16px]"></i>原始碼</a>
        </section>

        <nav v-for="g in groups" :key="g.title" :aria-label="g.title">
          <h2 class="mb-3 text-[12px] font-semibold tracking-[1.32px] text-[#666]">{{ g.title }}</h2>
          <ul class="text-[14px] text-[#555]">
            <li v-for="l in g.links" :key="l.label"><router-link :to="l.to" class="inline-flex min-h-9 items-center transition-colors hover:text-[#1B3A5C]">{{ l.label }}</router-link></li>
          </ul>
        </nav>
      </div>

      <div class="flex flex-col gap-2 pt-7 text-[12px] text-[#666] md:flex-row md:items-center md:justify-between">
        <p>© 2026 學易點. All rights reserved.</p>
        <p>作品展示用途，課程、講師與金額皆為示範資料</p>
      </div>
    </div>
  </footer>
</template>
