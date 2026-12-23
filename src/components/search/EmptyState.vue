<script setup>
const emit = defineEmits(['clear', 'search'])
defineProps({ hasFilters: { type: Boolean, default: false } })
const suggestions = ['React', 'Python', 'Figma', '品牌', 'css']
</script>

<template>
  <section class="empty">
    <h2 class="text-h3">目前沒有符合條件的課程</h2>
    <p class="mt-1 text-ink-2">{{ hasFilters ? '放寬篩選條件，或試試這些關鍵字' : '換個關鍵字試試' }}</p>
    <div class="mt-5 flex flex-wrap justify-center gap-2">
      <button v-for="s in suggestions" :key="s" type="button" class="chip" @click="emit('search', s)">{{ s }}</button>
    </div>
    <button v-if="hasFilters" type="button" class="btn mt-6" @click="emit('clear')">清除篩選</button>
    <router-link v-else :to="{ name: 'search', query: { all: 1 } }" class="btn mt-6">看全部課程</router-link>
  </section>
</template>
