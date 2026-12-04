<template>
  <v-card :class="['focus-card', { clickable: link || hover }]" v-bind="cardProps">
    <!-- title row: title, buttons (slot title-actions), back button on the right -->
    <template v-if="titleRow">
      <div class="title-row">
        <v-card-title v-if="title">{{ title }}</v-card-title>
        <slot name="title-actions" />
        <BackBtn v-if="back" :to="back" :text="backText" />
      </div>
      <v-card-subtitle v-if="subtitle">{{ subtitle }}</v-card-subtitle>
    </template>
    <slot />
  </v-card>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import BackBtn from './BackBtn.vue'

const props = defineProps({
  title: String,
  subtitle: String,
  link: Boolean,
  hover: Boolean,
  to: String,
  href: String,
  /** Route back to the overview: back button next to the title */
  back: String,
  /** Tooltip of the back button; defaults to the translation of `idi.announcement.back` */
  backText: String,
  // Pass through any other v-card props
})

const slots = useSlots()
// own title row when there is a back button or other title buttons; else v-card renders the title
const titleRow = computed(() => !!props.back || !!slots['title-actions'])

const cardProps = computed(() => {
  const { link, hover, back, backText, ...rest } = props
  return {
    ...rest,
    title: titleRow.value ? undefined : rest.title,
    subtitle: titleRow.value ? undefined : rest.subtitle,
    link: link || !!props.to || !!props.href,
    hover: hover || link || !!props.to || !!props.href
  }
})
</script>

<script lang="ts">
export default {
  name: 'FocusCard'
}
</script>
