import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import {
  applyThemeToDocument,
  getThemeDefinition,
  LEMON_THEME_LIST,
  loadThemeState,
  saveThemeState,
  type ThemeMode,
  type ThemePaletteId,
  type ThemeState,
} from '@lemon/themes';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  private readonly state = signal<ThemeState>(
    loadThemeState({
      defaultPalette: 'atom',
      defaultMode: 'dark',
    })
  );

  readonly palette = computed<ThemePaletteId>(() => this.state().palette);
  readonly mode = computed<ThemeMode>(() => this.state().mode);
  readonly isDark = computed<boolean>(() => this.state().mode === 'dark');
  readonly paletteDefinition = computed(() => getThemeDefinition(this.state().palette));
  readonly availablePalettes = LEMON_THEME_LIST;

  constructor() {
    effect(() => {
      const current = this.state();
      applyThemeToDocument(current, this.document);
      saveThemeState(current);
    });
  }

  setPalette(palette: ThemePaletteId): void {
    this.state.update((prev) => ({ ...prev, palette }));
  }

  togglePalette(): void {
    this.state.update((prev) => ({
      ...prev,
      palette: prev.palette === 'atom' ? 'slate' : 'atom',
    }));
  }

  setMode(mode: ThemeMode): void {
    this.state.update((prev) => ({ ...prev, mode }));
  }

  toggleMode(): void {
    this.state.update((prev) => ({
      ...prev,
      mode: prev.mode === 'dark' ? 'light' : 'dark',
    }));
  }
}
