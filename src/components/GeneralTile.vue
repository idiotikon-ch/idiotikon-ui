<template>
  <v-card 
    :class="['general-tile', tileClass, { 'general-tile--clickable': isClickable }]"
    :href="isClickable ? link : undefined"
    :to="isInternalLink ? link : undefined"
    :target="linkTarget !== '_self' ? linkTarget : undefined"
    :hover="isClickable"
    :ripple="isClickable"
    @click="handleClick"
  >
    <v-card-title v-if="title || $slots.title" class="text-h5">
      <slot name="title">
        <span v-html="title" />
      </slot>
    </v-card-title>

    <!-- Image viewer mode: clicking image opens fullscreen -->
    <ImageTile v-if="imageUrl && imageViewer" :image="{ src: imageUrl }" />

    <!-- Plain image mode -->
    <v-img v-else-if="imageUrl" :src="imageUrl" cover class="tile-image" />

    <v-card-text v-if="content || $slots.content" class="tile-body text-body-large cms-content">
      <slot name="content">
        <div v-html="content" />
      </slot>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import ImageTile from './ImageTile.vue'

const props = defineProps({
  title: {
    type: String,
    default: ''
  },
  content: {
    type: String,
    default: ''
  },
  imageUrl: {
    type: String,
    default: ''
  },
  link: {
    type: String,
    default: ''
  },
  linkTarget: {
    type: String,
    default: '_self'
  },
  tileClass: {
    type: String,
    default: 'sidebar tile-card'
  },
  imageViewer: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits<{
  click: [link: string, target: string]
}>()

// also a link given as to/href (falls through to the v-card)
const attrs = useAttrs()
const isClickable = computed(() => {
  return (!!props.link && props.linkTarget !== 'image') || !!attrs.to || !!attrs.href
})

const isInternalLink = computed(() => {
  return !!props.link && props.link.startsWith('/') && !['_blank', 'image'].includes(props.linkTarget)
})

function handleClick() {
  if (props.link && props.linkTarget !== 'image') {
    emit('click', props.link, props.linkTarget)
  }
}
</script>

<script lang="ts">
export default {
  name: 'GeneralTile'
}
</script>

<style scoped>
/* hand only on tiles with a link (Vuetify 4 sets no v-card--hover class) */
.general-tile {
  cursor: default;
}

.general-tile.general-tile--clickable,
.general-tile.general-tile--clickable * {
  cursor: pointer;
}

.tile-image {
  /* Image sizing handled by v-img cover prop */
}

.tile-body {
  /* Content area - apps can style via slots */
}
</style>
