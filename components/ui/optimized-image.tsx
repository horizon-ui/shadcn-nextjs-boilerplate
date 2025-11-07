'use client';

/**
 * OptimizedImage component wrapping next/image with Cloudflare Images
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - ref:optimised_image_component
 */

import Image, { ImageProps } from 'next/image';
import { buildImageUrl } from '@/services/image-url-builder';
import type { ImageFormat, ImageFit } from '@/validation/image-config.schema';

export interface OptimizedImageProps extends Omit<ImageProps, 'src'> {
  src: string;
  alt: string; // Make alt mandatory
  width?: number;
  height?: number;
  quality?: number;
  fit?: ImageFit;
  format?: ImageFormat;
  priority?: boolean;
}

/**
 * OptimizedImage component that wraps next/image with Cloudflare Images transformations
 * - Alt text is mandatory for accessibility
 * - Lazy loads by default (priority for LCP images only)
 * - Uses Cloudflare Images for transformations
 */
export function OptimizedImage({
  src,
  alt,
  width,
  height,
  quality,
  fit,
  format,
  priority = false,
  ...props
}: OptimizedImageProps) {
  // Build optimized image URL
  const urlResult = buildImageUrl(src, {
    width,
    height,
    quality,
    fit,
    format,
  });

  if (!urlResult.ok) {
    console.error('Failed to build image URL:', urlResult.error);
    // Fallback to original source
    return (
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        {...props}
      />
    );
  }

  return (
    <Image
      src={urlResult.value}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      {...props}
    />
  );
}
