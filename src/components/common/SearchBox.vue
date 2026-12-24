<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { courses } from '../../data/courses.js'
import { searchCourses } from '../../utils/courseSearch.js'

const props = defineProps({ keyword: { type: String, default: '' } })
const emit = defineEmits(['submit'])
const router = useRouter()

const text = ref(props.keyword)
const focused = ref(false)
const active = ref(-1)
watch(() => props.keyword, (v) => { text.value = v })
watch(text, () => { active.value = -1 })

const suggestions = computed(() => {
  const kw = text.value.trim().toLowerCase()
  if (!kw || !focused.value || kw === props.keyword.toLowerCase()) return []
  return searchCourses(courses, kw).items.slice(0, 5)
})

function openCourse(id) {
  focused.value = false
  text.value = props.keyword
  router.push({ name: 'courseDetail', params: { id } })
}

function submit(e) {
  /* 中文輸入法選字時的 Enter 不送出 */
  if (e.isComposing) return
  if (suggestions.value[active.value]) return openCourse(suggestions.value[active.value].id)
  focused.value = false
  emit('submit', text.value)
}

function move(step) {
  const n = suggestions.value.length
  if (n) active.value = (active.value + step + n + (active.value < 0 && step < 0 ? 1 : 0)) % n
}

function onFocusOut(e) {
  if (!e.currentTarget.contains(e.relatedTarget)) focused.value = false
}
</script>

<template>
  <div role="search" class="relative" @focusin="focused = true" @focusout="onFocusOut">
    <div
      class="flex h-[41px] w-full items-center rounded-[8px] border border-[#999999] bg-white pl-3 transition-colors duration-200 focus-within:border-[#3672B5] focus-within:ring-2 focus-within:ring-[#3672B5]/20 md:pl-5">
      <input v-model="text" type="text" placeholder="搜尋課程、技能或講師" aria-label="搜尋課程、技能或講師" role="combobox"
        :aria-expanded="suggestions.length > 0" aria-controls="search-suggestions" autocomplete="off" enterkeyhint="search"
        class="h-full min-w-0 flex-1 border-none bg-transparent text-[16px] font-medium text-ellipsis text-[#444] !outline-none placeholder:text-[#6E6E6E] md:text-sm"
        @focus="focused = true" @input="focused = true" @keydown.enter="submit" @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)" @keydown.esc="focused = false" />
      <button type="button" aria-label="搜尋"
        class="grid h-full w-10 shrink-0 place-items-center text-[#666] transition-colors duration-200 hover:text-[#3672B5]"
        @click="submit">
        <i class="fa-solid fa-magnifying-glass text-[16px]"></i>
      </button>
    </div>
    <Transition name="page">
      <ul v-if="suggestions.length" id="search-suggestions" role="listbox"
        class="absolute inset-x-0 top-full z-10 mt-1 min-w-[260px] overflow-hidden rounded-xl border border-[#E4E6EA] bg-white py-1 shadow-xl">
        <li v-for="(c, i) in suggestions" :key="c.id" role="option" :aria-selected="i === active">
          <button type="button" class="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px]"
            :class="i === active ? 'bg-[#EEF2F7]' : 'hover:bg-[#F8F9FA]'" @click="openCourse(c.id)">
            <span class="truncate font-medium text-[#222]">{{ c.title }}</span>
            <span class="shrink-0 text-[11px] text-[#666]">{{ c.categoryLabel }} · {{ c.level }}</span>
          </button>
        </li>
      </ul>
    </Transition>
  </div>
</template>
