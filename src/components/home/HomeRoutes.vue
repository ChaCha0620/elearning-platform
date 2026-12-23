<script setup>
import { computed, ref } from 'vue'
import CatMark from '../common/CatMark.vue'
import RouteLine from '../common/RouteLine.vue'
import { getDomain } from '../../data/learningPaths.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'
import { careerOptions, isQuizComplete, rankCareers } from '../../utils/careerQuiz.js'
import { planRoute } from '../../utils/routePlan.js'

const learning = useLearningStore()
const { quiz } = useProfileStore()

/* 做過測驗的人，先看自己最適合的那一條 */
const career = ref(isQuizComplete(quiz?.answers) ? rankCareers(quiz.answers)[0].key : careerOptions[0].key)
const target = computed(() => careerOptions.find((c) => c.key === career.value))
const color = computed(() => getDomain(target.value.domain).color)
const route = computed(() => planRoute({ career: career.value }))
const states = { completed: 'done', 'in-progress': 'current' }
const stops = computed(() => route.value.stops.map((s) => ({ ...s, state: states[learning.enrolledCourse(s.course.id)?.status] })))
</script>

<template>
  <!-- 貓的筆尖就是路線的起點：黃色與白色的交界是那條線 -->
  <section aria-labelledby="routes-title" :style="{ '--line': color }">
    <div class="bg-sun">
      <div class="wrap">
        <div class="lg:ml-[190px] lg:pb-12">
          <h2 id="routes-title" class="text-ui">我想成為</h2>
          <div class="mt-2.5 flex flex-wrap gap-2" role="group" aria-labelledby="routes-title">
            <button v-for="c in careerOptions" :key="c.key" type="button" :aria-pressed="career === c.key"
              class="chip border-transparent" @click="career = c.key">{{ c.title }}</button>
          </div>
        </div>
      </div>
    </div>
    <div class="wrap">
      <div class="drawing">
        <CatMark class="cat" />
        <span class="lead" aria-hidden="true"></span>
        <RouteLine :key="career" :stops="stops" :color="color" :terminal="target.title" />
      </div>
      <p class="mt-10 flex flex-wrap gap-x-6 gap-y-2 pb-16 text-ink-2 lg:ml-[190px] lg:pb-24">
        <span>{{ stops.length }} 門課，{{ route.hours }} 小時。每週學 5 小時，約 {{ route.weeks }} 週走完。</span>
        <router-link :to="{ name: 'search', query: { domain: target.domain } }" class="link text-ink">看{{ target.title }}的全部課程</router-link>
      </p>
    </div>
  </section>
</template>

<style scoped>
/* 手機：貓朝左，線從筆尖往下走 */
.drawing { position: relative; padding-top: 34px; }
.drawing::before { content: ''; position: absolute; inset: 0 -20px auto; height: 124px; background: var(--color-sun); }
.cat { position: relative; display: block; height: 92px; margin-left: 13px; transform: scaleX(-1); }
.lead { position: absolute; left: 10px; top: 122px; width: 8px; height: 40px; background: var(--line); transition: background-color .3s; }
.drawing :deep(.route) { position: relative; padding-top: 32px; }

@media (min-width: 768px) {
  .drawing::before { inset-inline: -40px; }
}

/* 桌機：線從筆尖往右走，剛好壓在黃白交界上 */
@media (min-width: 1024px) {
  .drawing { display: flow-root; padding: 0 0 0 190px; }
  .drawing::before { display: none; }
  .cat { position: absolute; left: 0; bottom: 100%; height: 150px; margin: 0 0 -3px; transform: none; }
  .lead { left: 141px; top: -4px; width: 64px; height: 8px; }
  .drawing :deep(.route) { margin-top: -14px; padding-top: 0; }
}
</style>
