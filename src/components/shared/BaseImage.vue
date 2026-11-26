<script setup lang="ts">
import type { ResponsiveImage } from '@/types/images';

type Props = {
  image: ResponsiveImage;
  alt: string;
  sizes: string;
  loading?: 'eager' | 'lazy';
};

const props = withDefaults(defineProps<Props>(), { loading: 'lazy' });
</script>

<template>
  <picture class="base-image">
    <source v-if="props.image.sources.avif" :srcset="props.image.sources.avif" type="image/avif" :sizes="props.sizes" />
    <source v-if="props.image.sources.webp" :srcset="props.image.sources.webp" type="image/webp" :sizes="props.sizes" />
    <img
      class="base-image__content"
      :src="props.image.img.src"
      :srcset="props.image.sources.jpeg"
      :sizes="props.sizes"
      :width="props.image.img.w"
      :height="props.image.img.h"
      :alt="props.alt"
      :loading="props.loading"
      decoding="async"
    />
  </picture>
</template>

<style scoped>
.base-image {
  display: block;
}

.base-image__content {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: inherit;
  object-position: inherit;
}
</style>
