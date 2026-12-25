<script setup>
import { computed } from 'vue'
import CatArt from '../common/CatArt.vue'
import CourseArt from '../common/CourseArt.vue'
import { useNextStep } from '../../composables/useNextStep.js'
import { getCourse } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'

/** 課表上方的一條「下一步」：只列一件現在最該做的事 */
const step = useNextStep()
const shown = computed(() => step.value.course || step.value.art)
const theme = computed(() => shown.value && getDomain(getCourse(shown.value.id).category).theme)
</script>

<template>
  <section aria-label="下一步" class="flex items-center gap-4 rounded-[28px] p-3 max-sm:flex-wrap sm:gap-6" :style="{ background: theme?.light || 'var(--color-brand-soft)' }">
    <component :is="shown ? 'router-link' : 'div'" v-bind="shown ? { to: { name: 'courseDetail', params: { id: shown.id } }, tabindex: -1, 'aria-hidden': true } : {}" class="shrink-0 max-sm:w-[104px]">
      <CourseArt v-if="shown" :course="getCourse(shown.id)" mobile="thumb" class="aspect-[8/5] w-full rounded-[18px] sm:w-[190px]" />
      <CatArt v-else :pose="step.cat" class="mx-auto w-full sm:w-[150px]" />
    </component>
    <div class="min-w-0 flex-1 max-sm:basis-[180px]">
      <p class="font-display text-[14px] sm:text-[15px]" :style="{ color: theme?.ink || 'var(--color-brand-deep)' }">下一步・{{ step.kicker }}</p>
      <h2 class="mt-0.5 text-[19px] leading-[1.35] text-ink sm:text-[24px]">{{ step.title }}</h2>
      <p class="mt-1 text-[15px] leading-[1.6] text-body max-sm:hidden">{{ step.text }}</p>
    </div>
    <p class="w-full px-1 text-[14px] leading-[1.6] text-body sm:hidden">{{ step.text }}</p>
    <div class="flex flex-wrap gap-2.5 max-sm:w-full sm:mr-4">
      <router-link v-for="(a, i) in step.actions" :key="a.label" :to="a.to" class="btn max-sm:flex-1" :class="i ? 'btn-light' : 'btn-primary'"><AppIcon v-if="step.course" name="play-fill" />{{ a.label }}</router-link>
    </div>
  </section>
</template>
