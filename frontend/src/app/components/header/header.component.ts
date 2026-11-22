import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { ThemeMode, ThemePaletteId } from '@lemon/themes';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  sseConnected = input<boolean>(false);
  isTriggeringAll = input<boolean>(false);
  anyActiveWatchers = input<boolean>(false);
  isPausingAll = input<boolean>(false);
  themePalette = input<ThemePaletteId>('atom');
  themeMode = input<ThemeMode>('dark');

  openCreateFolder = output<void>();
  openCreateWatcher = output<void>();
  triggerAll = output<void>();
  toggleAllCollection = output<void>();
  toggleThemeMode = output<void>();
  toggleThemePalette = output<void>();
}
