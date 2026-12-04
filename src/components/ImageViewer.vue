<template>
  <v-dialog v-model="dialogOpen" fullscreen scrim="black" @click="handleDialogClick">
    <v-carousel 
      ref="carouselRef" 
      v-model="currentIndex" 
      height="100%" 
      hide-delimiters 
      :show-arrows="images.length > 1" 
      :touch="!zoomed && !pinching"
      class="image-viewer-carousel"
    >
      <v-carousel-item v-for="(image, index) in images" :key="index">
        <!-- zoom: pinch, wheel, buttons; zoomed: the box scrolls (swipe, mouse drag, scrollbars) -->
        <div :ref="el => { if (index === currentIndex) zoomBox = el as HTMLElement }" class="zoom-box"
          :class="{ 'zoom-box--zoomed': zoomed && index === currentIndex, 'zoom-box--drag': dragging, 'zoom-box--on-img': onImg }"
          @wheel.prevent="onWheel" @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd"
          @touchcancel="onTouchEnd" @gesturestart.prevent @pointerdown="onPointerDown" @pointermove="onPointerMove" @click.capture="onBoxClick" @dblclick="onBoxDblClick">
          <v-img :src="image.src" :alt="image.alt || image.title || ''" contain
            :style="index === currentIndex ? { width: `${zoom * 100}%`, height: `${zoom * 100}%` } : undefined"
            class="zoom-img" />
        </div>

        <!-- Zoom buttons -->
        <div v-if="showControls" class="zoom-btns">
          <v-btn icon variant="outlined" color="white" :size="btnSize" class="viewer-btn" :disabled="!zoomed"
            :aria-label="t('imageViewer.zoomOut')" @click.stop="zoomOut">
            <v-icon :icon="mdiMagnifyMinusOutline" />
            <v-tooltip activator="parent" location="bottom" :text="t('imageViewer.zoomOut')" />
          </v-btn>
          <v-btn icon variant="outlined" color="white" :size="btnSize" class="viewer-btn" :disabled="zoom >= maxZoom"
            :aria-label="t('imageViewer.zoomIn')" @click.stop="zoomIn">
            <v-icon :icon="mdiMagnifyPlusOutline" />
            <v-tooltip activator="parent" location="bottom" :text="t('imageViewer.zoomIn')" />
          </v-btn>
        </div>

        <!-- Close button -->
        <v-btn v-if="showControls" :icon="mdiClose" variant="outlined" color="white" :size="btnSize" class="viewer-btn close-btn"
          @click.stop="dialogOpen = false" />

        <!-- Title overlay -->
        <v-sheet v-if="image.title && showControls" class="title-overlay" color="rgba(0, 0, 0, 0.7)">
          <div class="text-white text-center pa-4" v-html="image.title" />
        </v-sheet>

        <!-- Legend/description overlay -->
        <v-sheet v-if="(image.legend || image.description) && showControls" class="legend-overlay"
          color="rgba(0, 0, 0, 0.7)" :style="{ minHeight: compactLegend ? 'auto' : '180px' }">
          <div class="text-white text-center pa-4" v-html="image.legend || image.description" />
        </v-sheet>
      </v-carousel-item>

      <!-- Custom navigation buttons -->
      <template #prev="{ props }">
        <v-btn v-if="showControls" :icon="mdiChevronLeft" variant="outlined" color="white" :size="btnSize" class="viewer-btn"
          @click.stop="props.onClick" />
      </template>

      <template #next="{ props }">
        <v-btn v-if="showControls" :icon="mdiChevronRight" variant="outlined" color="white" :size="btnSize" class="viewer-btn"
          @click.stop="props.onClick" />
      </template>
    </v-carousel>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { mdiChevronLeft, mdiChevronRight, mdiClose, mdiMagnifyMinusOutline, mdiMagnifyPlusOutline } from '@mdi/js'
import { useIdiTranslate } from '../locale'
import { useDisplay } from 'vuetify'

export interface ImageViewerImage {
  src: string
  title?: string
  alt?: string
  legend?: string
  description?: string
}

const props = defineProps({
  /** Array of images to display */
  images: {
    type: Array as () => ImageViewerImage[],
    required: true
  },
  /** Initial image index to display */
  startIndex: {
    type: Number,
    default: 0
  },
  /** Controls dialog visibility (v-model) */
  modelValue: {
    type: Boolean,
    required: true
  },
  /** Use compact legend layout */
  compactLegend: {
    type: Boolean,
    default: false
  },
  /** Carousel background opacity (number 0-1) or color (string) */
  scrim: {
    type: [String, Number],
    default: 0.85
  }
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'close': [index: number]
}>()

const dialogOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const currentIndex = ref(0)
const showControls = ref(true)
const carouselRef = ref<any>(null)
const t = useIdiTranslate()

// smaller buttons on phones, so they cover less of the image
const { xs } = useDisplay()
const btnSize = computed(() => xs.value ? 'small' : 'default')

// Zoom 1x to 4x: buttons and keys + - go in steps, pinch and wheel without steps
const zoomLevels = [1, 1.5, 2, 3, 4]
const maxZoom = zoomLevels[zoomLevels.length - 1]
const zoom = ref(1)
const zoomed = computed(() => zoom.value > 1)
let zoomBox: HTMLElement | null = null
// scroll position to set after the next render (several zoom changes can come before it)
let target: { x: number, y: number } | null = null

/** Sets the zoom; the image point at (px, py) in the box stays there (default: middle). */
function setZoom(z: number, px?: number, py?: number, nx = px, ny = py) {
  z = Math.max(1, Math.min(maxZoom, z))
  const box = zoomBox
  if (!box) { zoom.value = z; return }
  const w = box.clientWidth, h = box.clientHeight
  px ??= w / 2; py ??= h / 2; nx ??= px; ny ??= py
  const sx = target?.x ?? box.scrollLeft, sy = target?.y ?? box.scrollTop
  // point as share of the image, then new scroll so that it is at (nx, ny)
  const fx = (sx + px) / (zoom.value * w), fy = (sy + py) / (zoom.value * h)
  target = { x: Math.max(0, fx * z * w - nx), y: Math.max(0, fy * z * h - ny) }
  zoom.value = z
  nextTick(() => {
    if (!target) return
    box.scrollLeft = target.x
    box.scrollTop = target.y
    target = null
  })
}

const zoomIn = () => setZoom(zoomLevels.find(l => l > zoom.value + 0.01) ?? maxZoom)
const zoomOut = () => setZoom([...zoomLevels].reverse().find(l => l < zoom.value - 0.01) ?? 1)

/** Point of an event relative to the zoom box. */
function boxPoint(x: number, y: number) {
  const r = zoomBox!.getBoundingClientRect()
  return [x - r.left, y - r.top] as const
}

// wheel and trackpad pinch (ctrl + wheel): zoom at the pointer, not the page
function onWheel(e: WheelEvent) {
  if (!zoomBox) return
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
  setZoom(zoom.value * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.002)), ...boxPoint(e.clientX, e.clientY))
}

// two fingers: zoom and move the image with the fingers; one finger: native scroll when zoomed
const pinching = ref(false)
let pinch: { d: number, x: number, y: number } | null = null

function touchInfo(e: TouchEvent) {
  const [a, b] = [e.touches[0], e.touches[1]]
  const [x, y] = boxPoint((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
  return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x, y }
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length !== 2 || !zoomBox) return
  pinching.value = true
  pinch = touchInfo(e)
  e.stopPropagation()
}

function onTouchMove(e: TouchEvent) {
  if (!pinching.value) return
  // no page zoom and no swipe to the next image
  e.preventDefault()
  e.stopPropagation()
  if (e.touches.length !== 2 || !pinch) return
  const now = touchInfo(e)
  setZoom(zoom.value * now.d / pinch.d, pinch.x, pinch.y, now.x, now.y)
  pinch = now
}

function onTouchEnd(e: TouchEvent) {
  if (!pinching.value) return
  e.stopPropagation()
  if (e.touches.length === 2) { pinch = touchInfo(e); return }
  pinch = null
  if (e.touches.length === 0) {
    pinching.value = false
    if (zoom.value < 1.05) setZoom(1)
  }
}

/** True if the point is on the image itself (not on the dark area around it). */
function isOnImage(x: number, y: number) {
  const img = zoomBox?.querySelector<HTMLImageElement>('img.v-img__img')
  if (!img || !img.naturalWidth) return true
  // the image is fitted (contain) into its element
  const r = img.getBoundingClientRect()
  const f = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight)
  const w = img.naturalWidth * f, h = img.naturalHeight * f
  const left = r.left + (r.width - w) / 2, top = r.top + (r.height - h) / 2
  return x >= left && x <= left + w && y >= top && y <= top + h
}

// cursor: grab on the image, arrow around it
const onImg = ref(true)
function onPointerMove(e: PointerEvent) {
  if (e.pointerType === 'mouse' && !dragging.value) onImg.value = isOnImage(e.clientX, e.clientY)
}

// mouse: drag moves the zoomed image; no click after a drag
const dragging = ref(false)
let moved = false

function onPointerDown(e: PointerEvent) {
  moved = false
  if (e.pointerType !== 'mouse' || e.button !== 0 || !zoomed.value || !zoomBox) return
  const box = zoomBox
  let lx = e.clientX, ly = e.clientY
  dragging.value = true
  const move = (ev: PointerEvent) => {
    if (Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) > 4) moved = true
    box.scrollLeft -= ev.clientX - lx
    box.scrollTop -= ev.clientY - ly
    lx = ev.clientX; ly = ev.clientY
  }
  const up = () => {
    dragging.value = false
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  e.preventDefault()
}

// click around the image: close; on the image: controls on/off (later, a double click cancels it)
let clickTimer: ReturnType<typeof setTimeout> | undefined
function onBoxClick(e: MouseEvent) {
  e.stopPropagation()
  if (moved) { moved = false; return }
  if (!isOnImage(e.clientX, e.clientY)) { dialogOpen.value = false; return }
  clearTimeout(clickTimer)
  clickTimer = setTimeout(() => { showControls.value = !showControls.value }, 250)
}

// double click or tap on the image: 2x at that point, zoomed: back to 1x
function onBoxDblClick(e: MouseEvent) {
  clearTimeout(clickTimer)
  if (!isOnImage(e.clientX, e.clientY)) return
  if (zoomed.value) setZoom(1)
  else setZoom(2, ...boxPoint(e.clientX, e.clientY))
}

// back to 1x for another image or when closed
watch([currentIndex, () => props.modelValue], () => { zoom.value = 1; target = null })

// Initialize index when dialog opens
watch(() => [props.modelValue, props.startIndex], ([isOpen, startIdx]) => {
  if (isOpen && typeof startIdx === 'number') {
    currentIndex.value = startIdx
    nextTick(() => {
      showControls.value = true
    })
  }
}, { immediate: true })

// Emit close event with final index
watch(dialogOpen, (isOpen) => {
  if (!isOpen) {
    emit('close', currentIndex.value)
  }
})

// Keyboard navigation
const handleKeyDown = (e: KeyboardEvent) => {
  if (!dialogOpen.value) return

  if (e.key === 'ArrowRight') {
    navigateNext()
  } else if (e.key === 'ArrowLeft') {
    navigatePrev()
  } else if (e.key === 'Escape') {
    dialogOpen.value = false
  } else if (e.key === '+' || e.key === '=') {
    zoomIn()
  } else if (e.key === '-') {
    zoomOut()
  }
}

const navigatePrev = () => {
  currentIndex.value = currentIndex.value === 0
    ? props.images.length - 1
    : currentIndex.value - 1
}

const navigateNext = () => {
  currentIndex.value = (currentIndex.value + 1) % props.images.length
}

// Toggle controls on image click
const handleDialogClick = () => {
  if (props.images[currentIndex.value]) {
    showControls.value = !showControls.value
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<script lang="ts">
export default {
  name: 'ImageViewer'
}
</script>

<style scoped>
/* Dark background for carousel */
.image-viewer-carousel {
  background-color: rgba(0, 0, 0, 0.85);
}

/* Override Vuetify's default v-overlay opacity if present */
.image-viewer-carousel :deep(.v-overlay) {
  opacity: 0.85 !important;
}

/* dark background: visible also on light images */
.viewer-btn {
  background-color: rgba(0, 0, 0, 0.55);
}

.close-btn {
  position: fixed;
  top: 12px;
  right: 12px;
  z-index: 1000;
}

/* left of the close button */
.zoom-btns {
  position: fixed;
  top: 12px;
  right: 68px;
  z-index: 1000;
  display: flex;
  gap: 8px;
}

/* phones: small buttons (40px) */
@media (max-width: 599.98px) {
  .zoom-btns {
    right: 60px;
  }
}

/* no browser zoom on the image (pinch zooms the image only) */
.zoom-box {
  width: 100%;
  height: 100%;
  overflow: hidden;
  touch-action: pan-x pan-y;
}

.zoom-box--zoomed {
  overflow: auto;
}

/* around the image: arrow (click closes); on it: hand (drag, double click zooms) */
.zoom-box {
  cursor: default;
  user-select: none;
}

.zoom-box--on-img {
  cursor: grab;
}

.zoom-box--drag {
  cursor: grabbing !important;
}

/* fills the box at 1x; zoomed: larger than the box (width/height in %) */
.zoom-img {
  width: 100%;
  height: 100%;
}

/* Vuetify caps v-img at 100% */
.zoom-box--zoomed .zoom-img {
  max-width: none;
  max-height: none;
  flex: none;
}

.title-overlay {
  position: fixed;
  top: 0;
  left: 5%;
  right: 5%;
}

.legend-overlay {
  position: fixed;
  bottom: 0;
  left: 5%;
  right: 5%;
}
</style>
