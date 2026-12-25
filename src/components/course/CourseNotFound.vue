<script setup>
import CatArt from '../common/CatArt.vue'
</script>

<template>
  <div class="mx-auto flex max-w-[480px] flex-col items-center px-6 pb-10 pt-8 text-center">
    <CatArt pose="void" class="mb-3 w-[280px]" />
    <h1 class="page-title">找不到這門課程</h1>
    <p class="page-desc">網址可能有誤，或課程已下架</p>
    <router-link :to="{ name: 'search' }" class="btn btn-primary btn-lg mt-6">探索課程</router-link>
  </div>
</template>
