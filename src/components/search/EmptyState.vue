<script setup>
import CatArt from '../common/CatArt.vue'

defineProps({ hasFilters: { type: Boolean, default: false } })
const emit = defineEmits(['clear', 'back', 'search'])
const suggestions = ['React', 'Python', 'Figma', '品牌', 'css']
</script>

<template>
  <section class="rounded-[28px] bg-white px-6 pb-10 pt-4 text-center shadow-sm">
    <CatArt pose="huh" say="蛤？" class="mx-auto mb-3 w-[220px]" />
    <h2 class="text-[22px] text-ink">目前沒有符合條件的課程</h2>
    <p class="mt-2 text-[15px] text-mute">{{ hasFilters ? '放寬左側的篩選條件，或試試這些關鍵字' : '試試這些關鍵字' }}</p>
    <div class="mt-5 flex flex-wrap justify-center gap-2">
      <button v-for="s in suggestions" :key="s" class="chip" @click="emit('search', s)">{{ s }}</button>
    </div>
    <button v-if="hasFilters" class="btn btn-primary mt-7" @click="emit('clear')">清除篩選條件</button>
    <button v-else class="btn btn-ghost mt-7" @click="emit('back')">回到課程大廳</button>
  </section>
</template>
