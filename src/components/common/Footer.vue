<template>
  <footer class="border-t border-[#E4E6EA] bg-[#F8F9FA]">
    <div class="mx-auto w-full max-w-[1200px] px-6 py-14 md:px-12 lg:px-20">
      <div class="grid gap-10 border-b border-[#E4E6EA] pb-12 md:grid-cols-[1.2fr_1fr_1fr] md:justify-items-center">
        <section class="space-y-4">
          <div class="flex items-center gap-2">
            <img src="/image.png" alt="學易點 Logo" class="h-10 w-auto" />
            <h2 class="text-[28px] font-extrabold tracking-[-0.72px] text-[#111111]">
              學易點<span class="text-[#1B3A5C]">.</span>
            </h2>
          </div>
          <p class="max-w-[260px] text-[13px] leading-[22px] text-[#777777]">
              資訊與設計人才的進修與轉職導航平台。精準、專屬、高效。
            </p>
          <a href="https://github.com/ChaCha0620/elearning-platform" target="_blank" rel="noopener"
            class="inline-flex items-center gap-2 rounded-lg border border-[#E4E6EA] px-3 py-2 text-xs text-[#555555] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <i class="fa-brands fa-github text-[16px]"></i> 原始碼
          </a>
        </section>

        <section>
          <h3 class="mb-5 text-[11px] font-semibold uppercase tracking-[1.32px] text-[#777777]">平台</h3>
          <ul class="space-y-2.5 text-sm text-[#555555]">
            <li><router-link :to="{ name: 'search' }" class="transition-colors hover:text-[#1B3A5C]">探索課程</router-link></li>
            <li><router-link :to="{ name: 'home', query: { quiz: 1 } }" class="transition-colors hover:text-[#1B3A5C]">測驗入口</router-link></li>
            <li><router-link :to="{ name: 'search', query: { domain: '前端開發 (Front-end)' } }" class="transition-colors hover:text-[#1B3A5C]">學習路徑</router-link></li>
            <li><router-link :to="{ name: 'achievements' }" class="transition-colors hover:text-[#1B3A5C]">完課獎勵</router-link></li>
          </ul>
        </section>

        <section>
          <h3 class="mb-5 text-[11px] font-semibold uppercase tracking-[1.32px] text-[#777777]">說明</h3>
          <ul class="space-y-2.5 text-sm text-[#555555]">
            <li><router-link :to="{ name: 'info', params: { slug: 'about' } }" class="transition-colors hover:text-[#1B3A5C]">關於專案</router-link></li>
            <li><router-link :to="{ name: 'info', params: { slug: 'guide' } }" class="transition-colors hover:text-[#1B3A5C]">使用指南</router-link></li>
            <li><router-link :to="{ name: 'info', params: { slug: 'terms' } }" class="transition-colors hover:text-[#1B3A5C]">使用條款</router-link></li>
            <li><router-link :to="{ name: 'info', params: { slug: 'privacy' } }" class="transition-colors hover:text-[#1B3A5C]">隱私說明</router-link></li>
          </ul>
        </section>
      </div>

      <div class="flex flex-col gap-4 pt-7 text-xs text-[#777777] md:flex-row md:items-center md:justify-between">
        <p>© 2026   學易點. All rights reserved.</p>
        <p>作品展示用途，課程與金額皆為示範資料</p>
      </div>
    </div>
  </footer>
</template>
