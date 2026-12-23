<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import StationCode from './StationCode.vue'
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
    <div class="flex h-11 w-full items-center rounded-lg border border-transparent bg-paper pl-4 transition-colors focus-within:border-ink focus-within:bg-white">
      <input v-model="text" type="text" placeholder="搜尋課程、技能或講師" aria-label="搜尋課程" role="combobox"
        :aria-expanded="suggestions.length > 0" aria-controls="search-suggestions" autocomplete="off" enterkeyhint="search"
        class="h-full min-w-0 flex-1 border-none bg-transparent text-[16px] outline-none placeholder:text-ink-3 focus-visible:shadow-none md:text-ui"
        @focus="focused = true" @input="focused = true" @keydown.enter="submit" @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)" @keydown.esc="focused = false" />
      <button type="button" aria-label="搜尋" class="grid h-full w-11 place-items-center text-ink-2 hover:text-ink" @click="submit"><i class="fa-solid fa-magnifying-glass"></i></button>
    </div>
    <Transition name="page">
      <ul v-if="suggestions.length" id="search-suggestions" role="listbox"
        class="absolute inset-x-0 top-full z-10 mt-2 min-w-[300px] overflow-hidden rounded-xl bg-white py-2 shadow-float">
        <li v-for="(c, i) in suggestions" :key="c.id" role="option" :aria-selected="i === active">
          <button type="button" class="flex w-full items-center gap-3 px-4 py-2.5 text-left text-ui"
            :class="i === active ? 'bg-paper' : 'hover:bg-paper'" @click="openCourse(c.id)">
            <StationCode :course-id="c.id" /><span class="truncate font-medium">{{ c.title }}</span>
          </button>
        </li>
      </ul>
    </Transition>
  </div>
</template>
