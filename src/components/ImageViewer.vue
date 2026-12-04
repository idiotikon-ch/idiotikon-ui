<template>
  <v-dialog v-model="dialogOpen" fullscreen scrim="black" @click="handleDialogClick">
    <v-carousel 
      ref="carouselRef" 
      v-model="currentIndex" 
      height="100%" 
      hide-delimiters 
      :show-arrows="images.length > 1" 
      :touch="zoom === 1"
      class="image-viewer-carousel"
    >
      <v-carousel-item v-for="(image, index) in images" :key="index">
        <!-- zoomed: the box scrolls (wheel, scrollbars, swipe) -->
        <div :ref="el => { if (index === currentIndex) zoomBox = el as HTMLElement }" class="zoom-box"
          :class="{ 'zoom-box--zoomed': zoom > 1 && index === currentIndex }">
          <v-img :src="image.src" :alt="image.alt || image.title || ''" contain
            :style="index === currentIndex ? { width: `${zoom * 100}%`, height: `${zoom * 100}%` } : undefined"
            class="zoom-img" />
        </div>

        <!-- Zoom buttons -->
        <div v-if="showControls" class="zoom-btns">
          <v-btn icon variant="outlined" color="white" :size="btnSize" class="viewer-btn" :disabled="zoomStep === 0"
            :aria-label="t('imageViewer.zoomOut')" @click.stop="setZoom(zoomStep - 1)">
            <v-icon :icon="mdiMagnifyMinusOutline" />
            <v-tooltip activator="parent" location="bottom" :text="t('imageViewer.zoomOut')" />
          </v-btn>
          <v-btn icon variant="outlined" color="white" :size="btnSize" class="viewer-btn" :disabled="zoomStep === zoomLevels.length - 1"
            :aria-label="t('imageViewer.zoomIn')" @click.stop="setZoom(zoomStep + 1)">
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

// Zoom in steps (buttons, keys + and -); keeps the middle of the visible part in place
const zoomLevels = [1, 1.5, 2, 3, 4]
const zoomStep = ref(0)
const zoom = computed(() => zoomLevels[zoomStep.value])
let zoomBox: HTMLElement | null = null

function setZoom(step: number) {
  step = Math.max(0, Math.min(zoomLevels.length - 1, step))
  const box = zoomBox
  const cx = box ? (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth : 0.5
  const cy = box ? (box.scrollTop + box.clientHeight / 2) / box.scrollHeight : 0.5
  zoomStep.value = step
  nextTick(() => {
    if (!box) return
    box.scrollLeft = cx * box.scrollWidth - box.clientWidth / 2
    box.scrollTop = cy * box.scrollHeight - box.clientHeight / 2
  })
}

// back to 1x for another image or when closed
watch([currentIndex, () => props.modelValue], () => { zoomStep.value = 0 })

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
    setZoom(zoomStep.value + 1)
  } else if (e.key === '-') {
    setZoom(zoomStep.value - 1)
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

.zoom-box {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.zoom-box--zoomed {
  overflow: auto;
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
