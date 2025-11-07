'use client';

/**
 * ResponsiveImage component with srcset generation
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - ref:responsive_image
 */

import Image, { ImageProps } from 'next/image';
import { buildResponsiveSrcSet, getSizesAttribute } from '@/services/image-url-builder';

export interface ResponsiveImageProps extends Omit<ImageProps, 'src' | 'srcSet' | 'sizes'> {
  src: string;
  alt: string; // Make alt mandatory
  preset: 'hero' | 'thumbnail' | 'avatar' | 'card' | 'gallery';
  priority?: boolean;
  sizes?: string; // Allow custom sizes override
}

/**
 * ResponsiveImage component that generates srcset using presets
 * - Alt text is mandatory for accessibility
 * - Uses named presets from config/images.json
 * - Generates srcset for multiple widths
 * - Lazy loads by default (priority for LCP images only)
 */
export function ResponsiveImage({
  src,
  alt,
  preset,
  priority = false,
  sizes,
  ...props
}: ResponsiveImageProps) {
  // Build srcset using preset
  const srcsetResult = buildResponsiveSrcSet(src, preset);

  if (!srcsetResult.ok) {
    console.error('Failed to build srcset:', srcsetResult.error);
    // Fallback to original source without srcset
    return (
      <Image
        src={src}
        alt={alt}
        priority={priority}
        {...props}
      />
    );
  }

  // Use custom sizes or generate from preset
  const sizesAttr = sizes || getSizesAttribute(preset);

  return (
    <Image
      src={src}
      alt={alt}
      srcSet={srcsetResult.value}
      sizes={sizesAttr}
      priority={priority}
      {...props}
    />
  );
}
