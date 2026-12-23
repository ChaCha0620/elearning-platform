<script setup>
defineProps({
  no: { type: Number, default: 0 },
  type: { type: String, default: 'video' },
  title: { type: String, default: '' },
  duration: { type: String, default: '' },
  status: { type: String, default: 'locked' },
  isCurrent: { type: Boolean, default: false },
  isAssignment: { type: Boolean, default: false }
})

const emit = defineEmits(['select', 'assignment'])
</script>

<template>
  <!-- 作業 -->
  <button v-if="isAssignment" type="button" @click="emit('assignment', no)"
    class="flex w-full items-center gap-3 rounded-[12px] border border-dashed px-[17px] py-3 text-left transition-all duration-200"
    :class="status === 'done' ? 'border-[#9BD1B3] bg-[#F3FAF6] hover:bg-[#EAF6EF]' : 'border-[#C9D3DE] bg-[#F7F9FB] hover:bg-[#EEF2F7]'">
    <span class="grid size-9 shrink-0 place-items-center rounded-[10px] bg-white">
      <i class="fa-solid fa-pen-to-square text-[14px]" :class="status === 'done' ? 'text-[#1A5C3A]' : 'text-[#1B3A5C]'"></i>
    </span>
    <span class="min-w-0 flex-1">
      <span class="block text-[13px] font-bold text-[#222]">{{ title }}</span>
      <span class="block text-[11px] text-[#666]">{{ duration }}</span>
    </span>
    <span class="shrink-0 text-[12px] font-bold" :class="status === 'done' ? 'text-[#1A5C3A]' : 'text-[#1B3A5C]'">
      {{ status === 'done' ? '✓ 已繳交' : '繳交作業' }} <i class="fa-solid fa-chevron-right text-[9px]"></i>
    </span>
  </button>

  <!-- Normal lesson row -->
  <button v-else type="button" :disabled="status === 'locked'" :title="status === 'locked' ? '尚未解鎖' : ''"
    class="flex w-full items-center gap-3 rounded-[10px] px-3 py-[10px] text-left transition-all duration-200" @click="status !== 'locked' && emit('select', no)" :class="{
      'bg-[#EEF2F7]': isCurrent,
      'hover:bg-[#F5F6F8]': !isCurrent && status !== 'locked',
      'cursor-pointer': status !== 'locked',
      'cursor-not-allowed opacity-70': status === 'locked'
    }">
    <!-- Icon -->
    <div class="grid size-7 shrink-0 place-items-center rounded-[7px]" :class="{
      'bg-[#D4EFE1]': status === 'done',
      'bg-[#EEF2F7]': status === 'current' || status === 'preview' || isCurrent,
      'bg-[#F0F2F5]': status === 'locked'
    }">
      <i v-if="type === 'video'" class="fa-solid fa-play text-[11px]"
        :class="{ 'text-[#1A5C3A]': status === 'done', 'text-[#1B3A5C]': status === 'current', 'text-[#BBB]': status === 'locked', 'text-[#2563EB]': status === 'preview' }"></i>
      <i v-else class="fa-solid fa-circle-question text-[12px]"
        :class="{ 'text-[#1A5C3A]': status === 'done', 'text-[#1B3A5C]': status === 'current', 'text-[#BBB]': status === 'locked' }"></i>
    </div>

    <!-- Content -->
    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
      <div class="flex items-center gap-2">
        <p class="text-[13px]" :class="{
          'text-[#111]': status !== 'locked' && !isCurrent,
          'font-semibold text-[#1B3A5C]': isCurrent,
          'text-[#777]': status === 'locked'
        }">
          {{ title }}
        </p>
        <span v-if="isCurrent"
          class="rounded px-[6px] py-[1px] bg-[#1B3A5C] text-[9px] font-bold uppercase tracking-[0.36px] text-white">
          目前進度
        </span>
      </div>
      <p class="text-[11px] text-[#666]">{{ duration }}</p>
    </div>

    <!-- Status icon -->
    <div class="shrink-0">
      <div v-if="status === 'done'" class="grid size-5 place-items-center rounded-[10px] bg-[#1A5C3A]">
        <i class="fa-solid fa-check text-[8px] text-white"></i>
      </div>
      <span v-else-if="status === 'preview'" class="rounded-full bg-[#2563EB] px-2.5 py-1 text-[11px] font-bold text-white">免費試看</span>
      <div v-else-if="isCurrent"
        class="grid size-5 place-items-center rounded-[10px] bg-[#1B3A5C] shadow-[0_0_0_0_rgba(27,58,92,0.15)]">
        <i class="fa-solid fa-play text-[7px] text-white"></i>
      </div>
      <!-- Locked -->
      <div v-else class="grid size-5 place-items-center rounded-[10px] border border-[#E5E7EB] bg-[#F0F2F5]">
        <span class="size-[5px] rounded-full bg-[#BBB]" />
      </div>
    </div>
  </button>
</template>
