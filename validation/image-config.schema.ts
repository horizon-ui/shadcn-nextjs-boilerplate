/**
 * Zod schemas for Cloudflare Images configuration
 * Following the AGENTS_FRONTEND.machine.yaml manifest
 *
 * @see AGENTS_FRONTEND.machine.yaml - images.config
 */

import { z } from 'zod';

export const ImagePresetSchema = z.object({
  name: z.string().min(1),
  description: z.string(),
  widths: z.array(z.number().positive()).min(1),
  quality: z.number().min(1).max(100),
  fit: z.enum(['scale-down', 'contain', 'cover', 'crop', 'pad']),
});

export const ImageDefaultsSchema = z.object({
  quality: z.number().min(1).max(100),
  format: z.enum(['auto', 'webp', 'avif', 'jpeg', 'png']),
  fit: z.enum(['scale-down', 'contain', 'cover', 'crop', 'pad']),
});

export const ImageConfigSchema = z.object({
  cloudflareAccountHash: z.string().min(1),
  presets: z.record(z.string(), ImagePresetSchema),
  defaults: ImageDefaultsSchema,
  allowedFormats: z.array(z.enum(['webp', 'avif', 'jpeg', 'png'])),
  maxSourceSize: z.number().positive(),
});

export type ImagePreset = z.infer<typeof ImagePresetSchema>;
export type ImageDefaults = z.infer<typeof ImageDefaultsSchema>;
export type ImageConfig = z.infer<typeof ImageConfigSchema>;

export type ImageFit = 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad';
export type ImageFormat = 'auto' | 'webp' | 'avif' | 'jpeg' | 'png';
