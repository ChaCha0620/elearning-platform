<script setup>
import DashboardSidebar from '../components/common/DashboardSidebar.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'

const pills = [
  { label: '探索課程', icon: 'fa-solid fa-compass', route: 'search' },
  { label: '課表', icon: 'fa-regular fa-calendar-days', route: 'schedule' },
  { label: '筆記總覽', icon: 'fa-regular fa-note-sticky', route: 'allNotes' },
  { label: '成就', icon: 'fa-solid fa-trophy', route: 'achievements' }
]
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA]">
    <Header>
      <template #links>
        <span class="hidden items-center gap-2 xl:flex">
          <router-link v-for="p in pills" :key="p.route" :to="{ name: p.route }"
            class="flex items-center gap-[5px] rounded-lg border border-[#E5E7EB] px-[10px] py-[6px] text-[12px] font-medium text-[#555] transition-colors duration-150 hover:border-[#1B3A5C]/30 hover:bg-[#EEF2F7] hover:text-[#1B3A5C]">
            <i :class="p.icon" class="text-[11px]"></i>{{ p.label }}
          </router-link>
        </span>
      </template>
    </Header>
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
