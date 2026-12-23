<script setup>
import DemoSchedule from './DemoSchedule.vue'
import DemoSkills from './DemoSkills.vue'

const notes = [
  { at: '03:12', text: 'useContext 會讓所有取用者重新渲染' },
  { at: '11:40', text: '拆成多個 Context，範圍越小越好' },
  { at: '18:05', text: '資料多的時候改用 Zustand' }
]
</script>

<template>
  <section id="how" class="mx-auto max-w-[1440px] px-4 py-16 md:px-10 lg:px-16 lg:py-24">
    <h2 class="home-title">選完課之後，才是重點</h2>
    <p class="mt-4 max-w-[34em] text-[16px] leading-[1.8] text-[#555]">下面兩個都可以直接操作，用的就是站內的排課與能力計算。</p>

    <div class="mt-12 grid items-start gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.35fr]">
      <div class="lg:pt-4">
        <h3 class="home-sub">課排進有空的時段</h3>
        <p class="home-text">選好一週裡能上課的時間，每一格會填進剛好上得完的章節。進度落後時按一下重新排課，也能匯出到 Google 或 Apple 行事曆。</p>
      </div>
      <div class="rounded-[20px] bg-white p-4 shadow-[0_1px_3px_rgba(13,34,56,.08)] md:p-7"><DemoSchedule /></div>
    </div>

    <div class="mt-16 grid items-start gap-x-16 gap-y-8 lg:mt-24 lg:grid-cols-[1.1fr_1fr]">
      <div class="order-2 rounded-[20px] bg-white p-4 shadow-[0_1px_3px_rgba(13,34,56,.08)] md:p-7 lg:order-1"><DemoSkills /></div>
      <div class="order-1 lg:order-2 lg:pt-4">
        <h3 class="home-sub">看得見自己差在哪</h3>
        <p class="home-text">每完成一章，相關技能的分數就會增加。雷達圖把現在和目標疊在一起，缺口最大的地方，會直接告訴你補哪一門課。</p>

        <h3 class="home-sub mt-14">筆記記得影片的時間</h3>
        <p class="home-text">邊看邊記，每一則都帶著當下的時間點。複習時點筆記，影片就跳回那一刻。</p>
        <ul class="mt-6 space-y-2" aria-label="筆記範例">
          <li v-for="n in notes" :key="n.at" class="flex items-center gap-3 rounded-[10px] bg-white px-4 py-3 text-[14px] text-[#333] shadow-[0_1px_3px_rgba(13,34,56,.08)]">
            <span class="rounded-[6px] bg-[#0D2238] px-2 py-0.5 font-mono text-[12px] font-bold text-white">{{ n.at }}</span>{{ n.text }}
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
