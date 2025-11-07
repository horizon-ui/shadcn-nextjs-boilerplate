/**
 * ImageUrlBuilder service for Cloudflare Images
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - images.url_builder
 */

import { ImageUrl, createImageUrl } from '@/types/branded';
import { Result, ok, err } from '@/types/result';
import type { ImageConfig, ImageFormat, ImageFit } from '@/validation/image-config.schema';
import { ImageConfigSchema } from '@/validation/image-config.schema';
import imageConfigJson from '@/config/images.json';

let cachedConfig: ImageConfig | null = null;

/**
 * Initialize and validate image configuration
 * ref:images.init
 */
export function initializeImageConfig(): Result<ImageConfig> {
  if (cachedConfig) {
    return ok(cachedConfig);
  }

  const parseResult = ImageConfigSchema.safeParse(imageConfigJson);

  if (!parseResult.success) {
    return err(new Error(`Invalid image config: ${parseResult.error.message}`));
  }

  cachedConfig = parseResult.data;
  return ok(cachedConfig);
}

/**
 * Get the cached image configuration
 */
export function getImageConfig(): ImageConfig {
  const result = initializeImageConfig();
  if (!result.ok) {
    throw result.error;
  }
  return result.value;
}

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  fit?: ImageFit;
  format?: ImageFormat;
}

/**
 * Build a Cloudflare Images URL with transformations
 */
export function buildImageUrl(
  source: string,
  options: ImageTransformOptions = {}
): Result<ImageUrl> {
  try {
    // Validate source is safe (prevent path traversal)
    if (source.includes('..') || source.includes('\\')) {
      return err(new Error('Invalid image source: path traversal detected'));
    }

    const config = getImageConfig();
    const transformations: string[] = [];

    if (options.width) {
      transformations.push(`width=${options.width}`);
    }
    if (options.height) {
      transformations.push(`height=${options.height}`);
    }
    if (options.quality) {
      transformations.push(`quality=${options.quality}`);
    }
    if (options.fit) {
      transformations.push(`fit=${options.fit}`);
    }
    if (options.format) {
      transformations.push(`format=${options.format}`);
    }

    const transformStr = transformations.join(',');
    const url = `/cdn-cgi/image/${transformStr}/${source}`;

    return ok(createImageUrl(url));
  } catch (error) {
    return err(error instanceof Error ? error : new Error('Failed to build image URL'));
  }
}

/**
 * Build a responsive srcset using a preset
 */
export function buildResponsiveSrcSet(
  source: string,
  presetName: string
): Result<string> {
  try {
    const config = getImageConfig();
    const preset = config.presets[presetName];

    if (!preset) {
      return err(new Error(`Unknown preset: ${presetName}`));
    }

    const srcsetEntries = preset.widths.map((width) => {
      const urlResult = buildImageUrl(source, {
        width,
        quality: preset.quality,
        fit: preset.fit,
        format: 'auto',
      });

      if (!urlResult.ok) {
        throw urlResult.error;
      }

      return `${urlResult.value} ${width}w`;
    });

    return ok(srcsetEntries.join(', '));
  } catch (error) {
    return err(error instanceof Error ? error : new Error('Failed to build srcset'));
  }
}

/**
 * Get sizes attribute for responsive images
 */
export function getSizesAttribute(
  presetName: string
): string {
  const config = getImageConfig();
  const preset = config.presets[presetName];

  if (!preset) {
    return '100vw';
  }

  // Generate sizes based on preset widths
  const maxWidth = Math.max(...preset.widths);

  if (presetName === 'hero') {
    return '100vw';
  } else if (presetName === 'thumbnail') {
    return '(min-width: 768px) 300px, 150px';
  } else if (presetName === 'avatar') {
    return '(min-width: 768px) 128px, 64px';
  } else if (presetName === 'card') {
    return '(min-width: 1024px) 800px, (min-width: 768px) 600px, 400px';
  } else if (presetName === 'gallery') {
    return '(min-width: 1024px) 1200px, (min-width: 768px) 800px, 600px';
  }

  return `${maxWidth}px`;
}
