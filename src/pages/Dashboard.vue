<script setup>
import DashboardSidebar from '../components/common/DashboardSidebar.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import SidebarLayout from '../components/common/SidebarLayout.vue'
import { canTransition } from '../utils/pageTransition.js'

const native = canTransition()
</script>

<template>
  <div class="flex min-h-screen flex-col bg-page">
    <Header />
    <SidebarLayout label="學習中心選單" class="flex-1">
      <template #side><DashboardSidebar /></template>
      <router-view v-slot="{ Component }">
        <component :is="Component" v-if="native" />
        <Transition v-else name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </router-view>
    </SidebarLayout>
    <Footer />
  </div>
</template>
