<script setup>
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
import DashboardSidebar from '../components/common/DashboardSidebar.vue'
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA]">
    <Header />
    <DashboardSidebar />
    <main class="min-h-screen px-4 pb-12 pt-[152px] md:px-8 lg:ml-[260px] lg:px-12 lg:pt-28 xl:px-16">
      <div class="mx-auto max-w-[1120px]">
        <router-view v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </router-view>
      </div>
    </main>
    <div class="lg:ml-[260px]">
      <Footer />
    </div>
  </div>
</template>
