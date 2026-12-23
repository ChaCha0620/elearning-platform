<template>
  <main class="wrap flex-1 py-24">
    <h1 class="page-title">找不到這門課程</h1>
    <p class="page-desc">網址可能有誤，或課程已下架。</p>
    <router-link :to="{ name: 'search' }" class="btn mt-6">探索課程</router-link>
  </main>
</template>
