<template>
  <v-card class="flex h-100 w-100" :href="href" :target="target" @click="handleClick"
    @mouseenter="hovering = true" @mouseleave="hovering = false">
    <v-img cover :src="imgUrl" class="h-100" :gradient="effectiveGradient">
      <div class="curtain-content text-white h-100 px-3 px-md-5 pt-3 pt-md-5 pb-2 d-flex flex-column"
        :class="active ? 'bg-primary' : ''"
        :style="{
          transform: active ? '' : 'translateY(45%)',
          opacity: active ? 0.8 : 1,
        }">
        <div class="curtain-title-box text-h5 text-bold">
          <!-- hidden copy at the same width: tells where the title wraps -->
          <div ref="measureEl" class="curtain-title-measure" aria-hidden="true" v-html="title" />
          <!-- one element per line, so every line slides from the center to the left -->
          <template v-if="lines">
            <div v-for="(line, i) in lines" :key="i" class="curtain-title-wrap" :class="{ 'curtain-title--left': left }">
              <div class="curtain-title curtain-title-line">{{ line }}</div>
            </div>
          </template>
          <div v-else class="curtain-title-wrap" :class="{ 'curtain-title--left': left }">
            <div class="curtain-title" :class="{ 'curtain-title--swap': swapping }" v-html="title" />
          </div>
        </div>
        <div v-if="content" class="text-body-medium mt-2 cms-content" :style="{ opacity: active ? 1 : 0 }" v-html="content" />
        <div v-if="actionText" class="text-body-medium text-bold mt-auto mb-2" v-html="actionText" />
      </div>
    </v-img>
  </v-card>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  imgUrl: string
  title: string
  content?: string
  actionText?: string
  gradient?: string
  /** External active state (e.g., from viewport tracking in consumer) */
  active?: boolean
  href?: string
  target?: '_blank' | '_self'
}>()

const defaultGradient = 'rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)'
const effectiveGradient = props.gradient === undefined ? defaultGradient : props.gradient

const emit = defineEmits<{
  click: []
}>()

const hovering = ref(false)
const active = computed(() => hovering.value || !!props.active)

// Lines of the title as rendered in the hidden copy; null if a word breaks across lines (then: fade instead of slide)
const measureEl = ref<HTMLElement>()
const lines = ref<string[] | null>(null)
function measureLines() {
  const el = measureEl.value
  if (!el) return
  const words: { text: string, top: number }[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let node: Node | null
  while ((node = walker.nextNode())) {
    const text = node.textContent ?? ''
    const re = /\S+/g
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      range.setStart(node, m.index)
      range.setEnd(node, m.index + m[0].length)
      const rects = [...range.getClientRects()].filter(r => r.width > 0)
      if (!rects.length) continue
      if (new Set(rects.map(r => Math.round(r.top))).size > 1) {
        lines.value = null
        return
      }
      words.push({ text: m[0].replace(/­/g, ''), top: Math.round(rects[0].top) })
    }
  }
  const result: string[] = []
  let top: number | undefined
  for (const w of words) {
    if (top === undefined || Math.abs(w.top - top) > 2) result.push(w.text)
    else result[result.length - 1] += ' ' + w.text
    top = w.top
  }
  lines.value = result.length ? result : null
}
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  measureLines()
  resizeObserver = new ResizeObserver(measureLines)
  if (measureEl.value) resizeObserver.observe(measureEl.value)
  document.fonts?.ready.then(measureLines)
})
watch(() => props.title, () => nextTick(measureLines))

// Lines slide; a title whose word breaks across lines cannot slide, so it fades out, aligns left, fades in
const swapMs = 500
const left = ref(active.value)
const swapping = ref(false)
let timers: ReturnType<typeof setTimeout>[] = []
watch(active, (on) => {
  timers.forEach(clearTimeout)
  if (lines.value) {
    swapping.value = false
    left.value = on
    return
  }
  swapping.value = true
  timers = [
    setTimeout(() => { left.value = on }, swapMs / 2),
    setTimeout(() => { swapping.value = false }, swapMs),
  ]
})
onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  resizeObserver?.disconnect()
})

const handleClick = () => {
  emit('click')
}
</script>

<script lang="ts">
export default {
  name: 'CurtainTile'
}
</script>

<style scoped>
.curtain-content {
  color: white;
  transition: all .5s ease;
}

.curtain-title-box {
  position: relative;
}

.curtain-title-measure {
  position: absolute;
  inset: 0 0 auto 0;
  visibility: hidden;
  pointer-events: none;
}

/* Title centered while only it shows, left when the curtain opens; transforms only, so the slide is smooth */
.curtain-title-wrap {
  transform: translateX(50%);
  transition: transform .5s ease;
}

.curtain-title {
  width: fit-content;
  max-width: 100%;
  text-align: center;
  transform: translateX(-50%);
  transition: transform .5s ease;
}

/* a measured line fits by definition; no rewrapping through rounding */
.curtain-title-line {
  white-space: nowrap;
}

.curtain-title--left,
.curtain-title--left .curtain-title {
  transform: none;
}

.curtain-title--left .curtain-title {
  text-align: left;
}

.curtain-title--swap {
  animation: curtain-title-fade .5s ease;
}

@keyframes curtain-title-fade {
  50% { opacity: 0; }
}

/* Reset margins on <p> tags rendered via v-html (e.g., from markdown) */
.curtain-content :deep(p) {
  margin: 0;
}

</style>
