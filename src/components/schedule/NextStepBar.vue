<script setup>
import { useNextStep } from '../../composables/useNextStep.js'

/** 課表上方的一條「下一步」：只列一件現在最該做的事 */
const step = useNextStep()
</script>

<template>
  <section aria-label="下一步" class="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-[#D3DEEA] bg-[#EEF2F7] px-5 py-3.5">
    <div class="min-w-0 flex-1 basis-[300px]">
      <p class="text-[12px] font-semibold text-[#2D5F97]">下一步・{{ step.kicker }}</p>
      <h2 class="mt-0.5 text-[16px] font-extrabold leading-6 text-[#111]">{{ step.title }}</h2>
      <p class="text-[13px] leading-5 text-[#555]">{{ step.text }}</p>
    </div>
    <div class="flex flex-wrap gap-2 max-sm:w-full">
      <router-link v-for="(a, i) in step.actions" :key="a.label" :to="a.to" class="btn !min-h-11 max-sm:flex-1" :class="i ? 'btn-ghost' : '!bg-[#2563EB] hover:!bg-[#1D4FD7]'"><i v-if="step.course" class="fa-solid fa-play text-[11px]"></i>{{ a.label }}</router-link>
    </div>
  </section>
</template>
