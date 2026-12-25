<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CourseArt from './CourseArt.vue'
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
    <div class="flex h-11 w-full items-center gap-2 rounded-2xl border-2 border-line bg-white pl-3.5 transition-[border-color,box-shadow] duration-200 focus-within:border-brand focus-within:shadow-[0_0_0_4px_rgb(54_114_181/0.14)] hover:border-line-strong focus-within:hover:border-brand">
      <AppIcon name="magnifying-glass" class="text-[17px] text-mute" />
      <input v-model="text" type="text" placeholder="搜尋課程、技能或講師" aria-label="搜尋課程、技能或講師" role="combobox"
        :aria-expanded="suggestions.length > 0" aria-controls="search-suggestions" autocomplete="off" enterkeyhint="search"
        class="h-full min-w-0 flex-1 border-none bg-transparent text-[16px] text-ellipsis text-ink !outline-none placeholder:text-mute md:text-[15px]"
        @focus="focused = true" @input="focused = true" @keydown.enter="submit" @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)" @keydown.esc="focused = false" />
      <button type="button" aria-label="搜尋" class="mr-1 grid h-8 w-9 shrink-0 place-items-center rounded-[11px] text-[15px] transition-colors"
        :class="text.trim() ? 'bg-brand text-white hover:bg-brand-deep' : 'text-faint'" @click="submit"><AppIcon name="arrow-right" /></button>
    </div>
    <Transition name="page">
      <ul v-if="suggestions.length" id="search-suggestions" role="listbox"
        class="absolute inset-x-0 top-full z-10 mt-2 min-w-[300px] overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-line">
        <li v-for="(c, i) in suggestions" :key="c.id" role="option" :aria-selected="i === active">
          <button type="button" class="group flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors" :class="i === active ? 'bg-brand-soft' : 'hover:bg-page'" @click="openCourse(c.id)">
            <CourseArt :course="c" class="h-11 w-[70px] shrink-0 rounded-lg" />
            <span class="min-w-0 flex-1">
              <span class="block truncate font-display text-[15px] text-ink">{{ c.title }}</span>
              <span class="block truncate text-[13px] text-mute">{{ c.categoryLabel }}・{{ c.level }}・{{ c.hours }} 小時</span>
            </span>
          </button>
        </li>
      </ul>
    </Transition>
  </div>
</template>
