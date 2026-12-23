<script setup>
/* 三種處境各給一個最短的入口；這是首頁唯一的入口區，不再另外放輪播 */
defineEmits(['open-quiz'])
const topics = ['React', 'Figma', 'Python', '品牌', 'SQL', '產品經理']
</script>

<template>
  <section class="bg-white">
    <div class="mx-auto max-w-[1440px] px-4 py-16 md:px-10 lg:px-16 lg:py-24">
      <h2 class="home-title">你現在卡在哪一步？</h2>
      <div class="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-3">
        <article class="start">
          <h3>不知道自己適合什麼</h3>
          <p>8 題情境題，算出你在六個職涯方向的適合程度，每一分都附上原因。</p>
          <button type="button" class="start-link" @click="$emit('open-quiz')">做方向測驗</button>
        </article>
        <article class="start">
          <h3>有想學的主題，不知道選哪門</h3>
          <p>選一個主題，回答幾個問題，課程會依符合度重新排序，並說明為什麼推薦。</p>
          <div class="mt-auto flex flex-wrap gap-2 pt-5">
            <router-link v-for="t in topics" :key="t" :to="{ name: 'search', query: { q: t, diagnose: 1 } }"
              class="rounded-full border border-[#C9D6E4] px-3.5 py-1.5 text-[13px] font-semibold text-[#2D5F97] transition-colors hover:border-[#3672B5] hover:bg-[#3672B5] hover:text-white">{{ t }}</router-link>
          </div>
        </article>
        <article class="start">
          <h3>買了課，一直沒時間上</h3>
          <p>告訴我們哪些時段有空，剩下的章節會自動排進每一週，臨時有事也能重排。</p>
          <router-link :to="{ name: 'schedule' }" class="start-link">安排我的課表</router-link>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.start { display: flex; flex-direction: column; border-top: 3px solid #0D2238; padding-top: 20px; }
.start h3 { font-size: 20px; font-weight: 800; letter-spacing: -.02em; color: #111; }
.start p { margin-top: 10px; font-size: 15px; line-height: 1.8; color: #555; }
.start-link { margin-top: auto; padding-top: 20px; align-self: flex-start; font-size: 15px; font-weight: 700; color: #3672B5; text-decoration: underline; text-underline-offset: 5px; text-decoration-thickness: 2px; text-decoration-color: #C9D6E4; }
.start-link:hover { text-decoration-color: currentColor; }
</style>
