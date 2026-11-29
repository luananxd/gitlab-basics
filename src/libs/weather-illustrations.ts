import type { ResponsiveImage } from '@/types/images';

export const illustrations = import.meta.glob<ResponsiveImage>('/src/assets/images/weather/*.png', {
  eager: true,
  import: 'default',
  query: '?responsive',
});
