export type ThemePreset =
    'theme-oklch-dark' |
    'theme-oklch-light' |
    'theme-oklch-sunset-tide' |
    'theme-oklch-horizon';

/** What a new visitor sees. The root layout's data-theme uses it too, so the first paint matches. */
export const DEFAULT_THEME: ThemePreset = 'theme-oklch-horizon';

/** The themes on offer, in the order the pulldown lists them and the footer's theme button cycles through them
    (from the default: light, dark, and back):
    Cobalt Horizon is theme-oklch-horizon.css, Aquaglass is theme-oklch-aquaglass.css, Embersteel is
    theme-oklch-embersteel.css. `mode` is the theme's part in the set, and picks the button's icon.

    Sunset Tide ('theme-oklch-sunset-tide', the original blue/orange dark theme) is retired, not deleted: its CSS,
    seeds and saved colors are all still there. To bring it back, add it here (with a mode and icon of its own) and
    let normalizeTheme return it. */
export type ThemeMode = 'default' | 'light' | 'dark';
export const THEME_OPTIONS: ReadonlyArray<{ id: ThemePreset; mode: ThemeMode; label: string }> = [
    { id: 'theme-oklch-dark', mode: 'dark', label: 'Embersteel [Dark]' },
    { id: 'theme-oklch-horizon', mode: 'default', label: 'Cobalt Horizon [Default]' },
    { id: 'theme-oklch-light', mode: 'light', label: 'Aquaglass [Light]' },
];

/** The theme after this one in the cycle. */
export function nextTheme(theme: ThemePreset) {
    const index = THEME_OPTIONS.findIndex((option) => option.id === theme);
    return THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length];
}

/** Map a saved theme value (including ids from older selectors) to a theme on offer. */
export function normalizeTheme(value: unknown): ThemePreset {
    // Sunset Tide is retired ('theme-oklch-classic' was its earlier id): whoever had it gets the default.
    if (value === 'theme-oklch-horizon' || value === 'theme-oklch-sunset-tide' || value === 'theme-oklch-classic') {
        return DEFAULT_THEME;
    }
    return value === 'theme-default-light' || value === 'theme-oklch-light'
        ? 'theme-oklch-light'
        // 'theme-oklch-embersteel' and 'theme-oklch-new-n-shiny' were Embersteel's earlier ids.
        : 'theme-oklch-dark';
}
