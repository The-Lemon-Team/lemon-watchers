import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-theme-mode');
    TestBed.configureTestingModule({});
  });

  it('defaults to Lemon Atom Theme in dark mode', () => {
    const service = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(service.palette()).toBe('atom');
    expect(service.mode()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('atom');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('toggles between light and dark mode and switches palette', () => {
    const service = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    service.toggleMode();
    TestBed.flushEffects();
    expect(service.mode()).toBe('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    service.togglePalette();
    TestBed.flushEffects();
    expect(service.palette()).toBe('slate');
    expect(document.documentElement.getAttribute('data-theme')).toBe('slate');
  });
});
