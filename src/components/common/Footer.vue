<template>
  <footer class="no-print border-t border-[#E4E6EA] bg-[#F8F9FA]">
    <div class="mx-auto w-full max-w-[1440px] px-4 pb-24 pt-12 md:px-10 md:pb-12 lg:px-16">
      <div class="grid gap-10 border-b border-[#E4E6EA] pb-12 grid-cols-2 md:grid-cols-[2fr_1fr_1fr]">
        <section class="col-span-2 space-y-4 md:col-span-1">
          <div class="flex items-center gap-2">
            <img src="/image.png" alt="學易點 Logo" class="h-10 w-auto" />
            <h2 class="text-[28px] font-extrabold tracking-[-0.72px] text-[#111111]">
              學易點<span class="text-[#1B3A5C]">.</span>
            </h2>
          </div>
          <p class="max-w-[260px] text-[13px] leading-[22px] text-[#5F6673]">
              幫資訊與設計工作者找出下一步該學什麼。
            </p>
          <a href="https://github.com/ChaCha0620/elearning-platform" target="_blank" rel="noopener"
            class="inline-flex items-center gap-2 rounded-lg border border-[#E4E6EA] px-3 py-2 text-xs text-[#555555] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <i class="fa-brands fa-github text-[16px]"></i> 原始碼
          </a>
        </section>

        <section>
          <h3 class="mb-5 text-[13px] font-bold text-[#5F6673]">平台</h3>
          <ul class="space-y-2.5 text-sm text-[#555555]">
            <li><router-link :to="{ name: 'search' }" class="transition-colors hover:text-[#1B3A5C]">探索課程</router-link></li>
            <li><router-link :to="{ name: 'home', query: { quiz: 1 } }" class="transition-colors hover:text-[#1B3A5C]">方向測驗</router-link></li>
            <li><router-link :to="{ name: 'search', query: { all: 1 } }" class="transition-colors hover:text-[#1B3A5C]">全部課程</router-link></li>
            <li><router-link :to="{ name: 'achievements' }" class="transition-colors hover:text-[#1B3A5C]">完課獎勵</router-link></li>
          </ul>
        </section>

        <section>
          <h3 class="mb-5 text-[13px] font-bold text-[#5F6673]">說明</h3>
          <ul class="space-y-2.5 text-sm text-[#555555]">
            <li><router-link :to="{ name: 'info', params: { slug: 'about' } }" class="transition-colors hover:text-[#1B3A5C]">關於專案</router-link></li>
            <li><router-link :to="{ name: 'info', params: { slug: 'guide' } }" class="transition-colors hover:text-[#1B3A5C]">使用指南</router-link></li>
            <li><router-link :to="{ name: 'info', params: { slug: 'terms' } }" class="transition-colors hover:text-[#1B3A5C]">使用條款</router-link></li>
            <li><router-link :to="{ name: 'info', params: { slug: 'privacy' } }" class="transition-colors hover:text-[#1B3A5C]">隱私說明</router-link></li>
          </ul>
        </section>
      </div>

      <div class="flex flex-col gap-4 pt-7 text-xs text-[#5F6673] md:flex-row md:items-center md:justify-between">
        <p>© 2026 學易點</p>
        <p>作品展示用途，課程與金額皆為示範資料</p>
      </div>
    </div>
  </footer>
</template>
