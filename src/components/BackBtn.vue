<template>
  <v-btn icon variant="plain" class="back-btn" :to="to" :aria-label="label"
    @click="emit('click')">
    <v-icon :icon="mdiChevronLeft" />
    <v-tooltip activator="parent" location="left" :text="label" />
  </v-btn>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { mdiChevronLeft } from '@mdi/js'
import { useIdiTranslate } from '../locale'

/** Icon button back to the overview, for the title row of a page (with tooltip). */
const props = defineProps<{
  /** Route to go back to; without it, only the click event */
  to?: string
  /** Defaults to the translation of `idi.announcement.back` */
  text?: string
}>()

const emit = defineEmits<{
  click: []
}>()

const t = useIdiTranslate()
const label = computed(() => props.text ?? t('announcement.back'))
</script>

<script lang="ts">
export default {
  name: 'BackBtn'
}
</script>

<style scoped>
/* gray like the other icon buttons (plain variant dims it); not the link color of the page */
.back-btn {
  color: rgba(var(--v-theme-on-surface), var(--v-high-emphasis-opacity));
}
</style>
