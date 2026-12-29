import type { Page } from '@playwright/test';
import { MUSIQUE } from '../../src/config';

/** Une bande de quatre, sans musique. Quand la musique est retirée du site, le choix n'existe plus : seul le format reste à prendre. */
export const sansMusique = (page: Page, [mode, format] = ['Nhạc', 'Khổ ảnh']) => (MUSIQUE ? page.getByRole('combobox', { name: mode }).selectOption('libre') : page.getByRole('combobox', { name: format }).selectOption('strip4'));
