<script setup>
import { computed } from 'vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { coursesInTopic, levelRank } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
import { missingPrereqs } from '../../utils/fit.js'
import { spaced } from '../../utils/format.js'

/** 試看完第一章：剛好就買、不確定就測、太難太簡單就換一門 */
const props = defineProps({
  course: { type: Object, required: true },
  /* 這個單元有測驗時：{ title, count } */
  quiz: { type: Object, default: null }
})
defineEmits(['quiz'])
const { toggle, isInCart, isOwned } = useAddCourse()
const { user } = useFit()
const { openLevelTest } = useDiagnosis()

const inTopic = computed(() => coursesInTopic(props.course).filter((c) => !isOwned(c.id)))
const gap = (c) => levelRank(c.level) - levelRank(props.course.level)
/* 太難：缺的先修優先，其次是同主題低一級的；太簡單：同主題高一級的 */
const easier = computed(() => missingPrereqs(props.course, user.value)[0] || inTopic.value.findLast((c) => gap(c) < 0))
const harder = computed(() => inTopic.value.find((c) => gap(c) > 0))
const others = computed(() => [{ when: '太難', course: easier.value }, { when: '太簡單', course: harder.value }].filter((o) => o.course))
</script>

<template>
  <section aria-labelledby="trial-next" class="bg-brand-soft p-5 sm:rounded-[24px] md:px-7 md:py-6">
    <h2 id="trial-next" role="status" class="text-[21px] text-ink">第一章看完了，跟得上嗎？</h2>
    <div class="mt-4 flex gap-3 max-md:flex-col">
      <div class="flex flex-1 flex-col items-start rounded-[18px] bg-white p-4">
        <h3 class="text-[17px] text-ink">剛剛好</h3>
        <p class="mb-3 mt-1 text-[14px] leading-[1.6] text-body">加入之後，另外 {{ course.lessonCount - 1 }} 章不用照順序，想看哪一章都可以。</p>
        <router-link v-if="isInCart(course.id)" :to="{ name: 'checkout' }" class="btn btn-green btn-sm mt-auto">已加入，前往結帳<AppIcon name="arrow-right" /></router-link>
        <button v-else type="button" class="btn btn-primary btn-sm mt-auto" @click="toggle(course)"><AppIcon name="bag" />{{ course.price }} 加入購物車</button>
      </div>
      <div class="flex flex-1 flex-col items-start rounded-[18px] bg-white p-4">
        <h3 class="text-[17px] text-ink">還不確定</h3>
        <template v-if="quiz">
          <p class="mb-3 mt-1 text-[14px] leading-[1.6] text-body">做做看「{{ quiz.title }}」測驗，答不出來的地方，就是這門課會教的。</p>
          <button type="button" class="btn btn-soft btn-sm mt-auto" @click="$emit('quiz')">測 {{ quiz.count }} 題看看</button>
        </template>
        <template v-else>
          <p class="mb-3 mt-1 text-[14px] leading-[1.6] text-body">花 3 分鐘測一下{{ spaced(course.categoryLabel) }}的程度，測完會告訴你該從哪一門開始。</p>
          <button type="button" class="btn btn-soft btn-sm mt-auto" @click="openLevelTest(getDomain(course.category).key)">測測我的程度</button>
        </template>
      </div>
      <div class="flex-1 rounded-[18px] bg-white p-4">
        <h3 class="text-[17px] text-ink">{{ others.length === 1 ? others[0].when : '太難或太簡單' }}</h3>
        <p class="mt-1 text-[14px] leading-[1.6] text-body">也有別的程度可以選：</p>
        <p v-for="o in others" :key="o.when" class="mt-1.5 text-[14px] leading-[1.6] text-body"><template v-if="others.length > 1">{{ o.when }}　</template><router-link :to="{ name: 'courseDetail', params: { id: o.course.id } }" class="text-[15px] font-semibold text-brand-deep underline underline-offset-4">{{ o.course.title }}</router-link>（{{ o.course.level }}）</p>
      </div>
    </div>
  </section>
</template>
