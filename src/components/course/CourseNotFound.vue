<template>
  <div class="flex flex-col items-center gap-4 px-6 py-32 text-center">
    <p class="text-lg font-bold text-[#555]">找不到這門課程</p>
    <p class="text-sm text-[#5F6673]">網址可能有誤，或課程已下架</p>
    <router-link :to="{ name: 'search' }"
      class="rounded-lg bg-[#3672B5] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2d5f97]">
      探索課程
    </router-link>
  </div>
</template>
