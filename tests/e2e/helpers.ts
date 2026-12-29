import type { Page } from '@playwright/test';
import { MUSIC } from '../../src/config';

/** A strip of four, without music. When music is removed from the site, the choice no longer exists: only the format is left to pick. */
export const noMusic = (page: Page, [mode, format] = ['Nhạc', 'Khổ ảnh']) => (MUSIC ? page.getByRole('combobox', { name: mode }).selectOption('free') : page.getByRole('combobox', { name: format }).selectOption('strip4'));
