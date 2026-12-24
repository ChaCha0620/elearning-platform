<template>
  <div class="flex flex-col items-center gap-3 px-6 py-32 text-center">
    <h1 class="text-[20px] font-bold text-[#111]">找不到這門課程</h1>
    <p class="text-[14px] text-[#666]">網址可能有誤，或課程已下架</p>
    <router-link :to="{ name: 'search' }" class="btn mt-3">探索課程</router-link>
  </div>
</template>
