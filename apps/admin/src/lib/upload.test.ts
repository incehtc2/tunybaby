import { describe, expect, it } from 'vitest';
import { IMAGE_MAX_BYTES, imageFileProblem, storagePath } from './upload';

describe('imageFileProblem', () => {
  it('webp, jpeg ve png kabul edilir', () => {
    for (const type of ['image/webp', 'image/jpeg', 'image/png']) {
      expect(imageFileProblem({ type, size: 1000 })).toBeNull();
    }
  });
  it('diğer türler reddedilir', () => {
    expect(imageFileProblem({ type: 'image/gif', size: 1000 })).toBe('type');
    expect(imageFileProblem({ type: 'application/pdf', size: 1000 })).toBe('type');
  });
  it('5 MB üstü reddedilir', () => {
    expect(imageFileProblem({ type: 'image/png', size: IMAGE_MAX_BYTES + 1 })).toBe('size');
    expect(imageFileProblem({ type: 'image/png', size: IMAGE_MAX_BYTES })).toBeNull();
  });
});

describe('storagePath', () => {
  it('klasör ve rastgele ad; jpeg uzantısı jpg', () => {
    expect(storagePath('banners', { type: 'image/jpeg' }, 'abc')).toBe('banners/abc.jpg');
    expect(storagePath('banners', { type: 'image/webp' }, 'abc')).toBe('banners/abc.webp');
  });
});
