import { TestBed } from '@angular/core/testing';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
    }).compileComponents();
  });

  it('should create the header component', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
  });

  it('should render the brand title', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Lemon Watchers');
  });

  it('should emit openCreateFolder on button click', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    let emitted = false;
    component.openCreateFolder.subscribe(() => (emitted = true));

    const el = fixture.nativeElement as HTMLElement;
    const btn = el.querySelectorAll('button')[0];
    btn.click();

    expect(emitted).toBe(true);
  });

  it('should emit theme toggle events when theme buttons are clicked', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    let modeToggled = false;
    let paletteToggled = false;
    component.toggleThemeMode.subscribe(() => (modeToggled = true));
    component.toggleThemePalette.subscribe(() => (paletteToggled = true));

    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('[data-testid="theme-mode-toggle"]') as HTMLButtonElement).click();
    (el.querySelector('[data-testid="theme-palette-toggle"]') as HTMLButtonElement).click();

    expect(modeToggled).toBe(true);
    expect(paletteToggled).toBe(true);
  });
});
