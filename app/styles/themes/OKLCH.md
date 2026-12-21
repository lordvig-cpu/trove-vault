The app has three themes: Cobalt Horizon (the default), Aquaglass (Light) and Embersteel (Dark). New sessions
start in Cobalt Horizon. The bottom-right footer button shows the current theme's icon and moves on to the next:
default, light, dark, and round again. Preference storage remembers your selection. Older saved light preferences
resolve to Aquaglass, older dark/premium preferences to Embersteel, and Sunset Tide to the default.

Click either color swatch in the footer to open a compact color square and
hue slider, with no eyedropper or browser-specific controls. Drag in the square
to change saturation/brightness, or use the arrow keys (Shift for larger steps).
Escape or clicking outside closes the picker. Selections update the palette
and the adjacent HEX value immediately.
The footer's Primary and Secondary inputs also accept 3- or 6-digit HEX values,
with or without `#`. Valid input immediately recalculates
both palettes. Your seeds persist across reloads; Reset restores the CSS
defaults. Incomplete input keeps the last valid color. These controls override
the two CSS seeds for both modes without changing the active light/dark mode.

Edit `--oklch-blue` and `--oklch-yellow` in `theme-oklch-dark.css` to recolor
both modes. CSS performs the color calculations; no regeneration is needed.
Use a browser that supports CSS relative colors (`oklch(from …)`).

`theme-oklch.css` is the shared recipe. Its dark colors are calculated from
the seeds using calibrated lightness/chroma ratios and hue offsets. Those
relationships reproduce Premium Contrast's colors, including its semantic
green/red/violet colors, while preserving gradient positions, textures and
opacity. The RGB suffixes on internal sample names identify the original
calibration color; their values are relative OKLCH expressions.

The secondary (amber-family) hue offsets are scaled by how far the seed's hue is above 35°
(`clamp(0, (h - 35) / 50, 1)`): full strength for a gold seed (hue about 85°, where the original
palette was calibrated), shrinking toward zero for orange and red seeds. Without that, the fixed
-15° to -39° offsets that turn gold into brown-orange pushed an orange seed into red. Red seeds
(hue 35° or less) now keep every amber-family color at the seed's own hue.

Light mode applies these rules to the same dark samples:

| Role | Lightness | Chroma |
| --- | --- | --- |
| Surface | `1.08 - 0.65 × L` | `0.38 × C` |
| Text/icons | `0.85 - 0.65 × L` | `0.75 × C` |
| Accent/border | `0.72 × L` | `0.75 × C` |

Hue stays constant. Lightness is clamped to [0, 1]. Black shadows retain
their hue and use 18% of their original opacity; glows use 55%. White button
labels and translucent highlights retain their purpose. These are design
relationships, not a guarantee of contrast for arbitrary replacement seeds.

Tune the coefficients in `theme-oklch-light.css` to adjust the derived light
appearance without maintaining a second component palette. The legacy default
theme registries have been removed; OKLCH and semantic tokens supply both modes.
Premium Contrast is retained as generator input and is not imported at runtime.

To recalibrate after deliberately changing Premium Contrast, run
`node scripts/generate-oklch-theme.mjs`. This rewrites only `theme-oklch.css`;
it preserves the editable seeds and mode rules.

Component styles consume the readable aliases in `theme-semantic.css`.
`--primary-*` follows the first seed and `--secondary-*` follows the second;
shared text and surface roles have their own prefixes. See
[`README.md`](README.md) for the naming guide.

## Neutral poles and status colors

The only literal black/white/cyan/`rgba()` values live in `theme-oklch-dark.css` (defaults) and
`theme-oklch-light.css` (overrides). Everything else consumes them:

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--pole-surface` | black | white | what dark fills mix toward (flyout cards, input wells, dropdown wash) |
| `--pole-shade` | black | deep brown | sunken tint / inner shadow (`bg-shade/40`) |
| `--pole-glint` | white | deep ink | hover border/text/tint on amber controls (`hover:border-glint`) |
| `--pole-sheen` | white | white | translucent top highlights |
| `--pole-label` | white | white | text/knob on a solid accent fill (`text-label`, `bg-label`) |
| `--status-*` | | | dock drop-zone ok/danger roles (warning is `--secondary-accent`) |
| `--flyout-ink-l/-c`, `--badge-ink-l/-c` | | | title / badge ink lightness, deepened in light |

Tailwind exposes the poles as `shade`, `glint`, `sheen`, `label` colors (`@theme inline` in
`globals.css`), which also re-points the stock slate/amber/red/rose/emerald shades the template
editor uses at theme roles. Don't write `black`, `white`, `cyan`, hex or `rgba()` in a component.
Known exceptions: `lib/color.ts` default seeds and `PICKER_START` in `TemplateAppearanceControls.tsx`
(JS needs a real hex), and template-owned colors stored as user data.

## Themes and the Background seed

The footer pulldown offers the same three themes (`THEME_OPTIONS` in `types/theme.ts`). A gear beside it shows and hides the five color pickers.



- **Dark** is EmberSteel (`theme-oklch-embersteel.css`): a near-black workspace with slate panels and amber
  accents. Surfaces are the seed mixed into the fixed `--ember-base`.
- **Light** is Aquaglass Horizon (`theme-oklch-aquaglass.css`): a pale blue-white workspace of white glass
  panels with navy ink and orange highlights. It has its own rule set and its own role mapping, not
  EmberSteel mixed toward white (see below).
- **Sunset Tide** is the original blue/orange dark theme: just the shared recipe on the seeds in
  `theme-oklch-dark.css`, with none of the files above loaded. Retired, not deleted: it is not offered
  anywhere, but its CSS and seeds stay. `types/theme.ts` says how to bring it back.
- **Cobalt Horizon** (`theme-oklch-horizon.css`): a cobalt-blue dark workspace whose content sits on white
  "paper" (see below).

These themes reuse the shared recipe (`theme-oklch.css`) and re-state the chrome in their own file.
`DEFAULT_SEEDS` in `OklchSeedControls.tsx` mirrors every theme's default seeds for the picker display and
must be kept in step with the CSS. Each theme saves its own seeds (`uc_oklch_*` for Sunset Tide,
`uc_oklch_*_embersteel` for Dark, `uc_oklch_*_embersteel_light` for Light, `uc_oklch_*_horizon` for Cobalt Horizon).

`--oklch-bg` is optional in Sunset Tide: unset, the calibrated canvas samples (`--oklch-blue-10-15-24`,
`--oklch-blue-8-12-20`) fall back to their blue-derived expressions (`scripts/generate-oklch-theme.mjs`
emits that); set, the Background picker replaces them. Wash strength at the top and around
flyouts/toolbars is `--flyout-glow-top` / `--flyout-glow-outer`; `--flyout-heading` is the split-flyout
title color.

### Aquaglass Horizon (Light): five colors

The same five pickers play different roles than in EmberSteel: the Primary Accent is the orange *highlight*,
not the panel color.

| Picker | Seed | Drives |
| --- | --- | --- |
| Background | `--oklch-bg` | canvas and grid |
| Primary | `--oklch-primary` | header/footer bars, panel and card tints, every blue line and heading (deepened) |
| Primary Accent | `--oklch-blue` | the orange highlight: active tab, selected rows, tree icons, badges, solid buttons |
| Secondary | `--oklch-secondary` | idle tabs and pressed/hover tints |
| Secondary Accent | `--oklch-yellow` | soft edge and glow around flyouts/toolbars; its deeper form is the orange control ink |

Defaults: `#F4F9FF`, `#E3F0FF`, `#FF8F08`, `#D6EAFE`, `#FFB74D`. The `--aqua-*` variables at the top of the
file are the derived roles (ink levels, lines, glass fills, shadow); everything else maps them onto the same
variable contract EmberSteel uses.

### EmberSteel (Dark): five colors

| Picker | Seed | Drives |
| --- | --- | --- |
| Background | `--oklch-bg` | the darkest: inset wells (search fields, inputs, segmented controls) |
| Primary | `--oklch-primary` | the main surface: canvas and grid (deepened to about 16% of it, `#0C1115` by default), side/bottom panels (deepened less), flyout bodies and section cards; the header shades from it (lightened toward Secondary) and the footer is a darker flat tint of it |
| Primary Accent | `--oklch-blue` | rules and borders, muted text and icons; buttons, focus |
| Secondary | `--oklch-secondary` | raised surfaces: the selected tree row, flyout heads, tab bands, template toolbars and drop-downs |
| Secondary Accent | `--oklch-yellow` | default text, edges and selected states inside menus/toolbars |

Panels, flyout heads and toolbars are their seed mixed 70-86% into the fixed dark `--ember-base`, so they sit just under the seed; the canvas, flyout bodies, inset wells and selected row are the seed itself. These roles were remapped to match the design mockup (sampled pixel values).

### Cobalt Horizon (Dark): five colors and the paper

| Picker | Seed | Drives |
| --- | --- | --- |
| Background | `--oklch-bg` | canvas, inset wells, badges |
| Primary | `--oklch-primary` | side/bottom panels, header/footer bars, cards; the ink on the paper (deepened) |
| Primary Accent | `--oklch-blue` | edges and rules, muted text; a trace of it tints the paper |
| Secondary | `--oklch-secondary` | flyout heads, toolbars, the frame around a white sheet, the selected row |
| Secondary Accent | `--oklch-yellow` | tabs, badges, icons, primary buttons |

Defaults: `#02182D`, `#153C5B`, `#70A6CE`, `#34668B`, `#FF9B00`. Surfaces are mixes of the seeds themselves, never of
a fixed near-black like `--ember-base`, which is why the same seeds come out much darker in EmberSteel.

The white areas are one scope, `:is(.content-paper, .layout-sheet, :not(.hoverHint) > .menuShellBody .childrenContainer)`, which re-points the color
roles used inside it to navy ink on white. If a control inside a flyout or a `.content-paper` shows light text on
white in this theme, the role it uses is missing from that block: add it there, not as a rule for the control.
`.content-paper` (a wrapper in `ItemDetailView`) and `.layout-sheet` (a template layout's root in the item view and the
editor's Preview; the edit canvas stays dark) are unstyled in every other theme.

### Five colors in Sunset Tide

Sunset Tide uses the same five pickers and the same mapping. `--oklch-primary` and
`--oklch-secondary` default to the same colors as blue and yellow (as separate seeds, never linked to them), so an untouched
palette is unchanged; setting them recolors only the header/footer and main content (`--nav-header-*`, `--content-card-*`, `--content-pill-*`, `--studio-grid-*` glow, `--content-border-*`,
`--nav-footer-*`, `--col-dropdown-*`) and the surfaces of the tree submenus and search menus
(`--tree-menu-*`, `--tree-filter-*`, the `--flyout-*` body/tab fills). The generator emits those as
`--oklch-primary-*` / `--oklch-secondary-*` samples with the same ratios as the blue/yellow ones.
Default text in menus and toolbars is the secondary accent (`--menu-ink` in `theme-semantic.css`).
Menu edges and glows stay on the secondary accent.