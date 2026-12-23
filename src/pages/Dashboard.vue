<script setup>
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
import DashboardSidebar from '../components/common/DashboardSidebar.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <Header />
    <div class="wrap flex-1 pb-20 pt-16 lg:grid lg:grid-cols-[168px_minmax(0,1fr)] lg:gap-14 lg:pt-28">
      <DashboardSidebar />
      <main class="min-w-0 pt-8 lg:pt-0">
        <router-view v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </router-view>
      </main>
    </div>
    <Footer />
  </div>
</template>
