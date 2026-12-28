---
name: tactile-hardware-minimalism
description: Tactile Hardware Minimalism ("Braun × Teenage Engineering × Nothing") design system, dual-theme palettes, typography rules, and hardware UI primitives for MAGNAnakaw.
---

# Tactile Hardware Minimalism — MAGNAnakaw Design System

MAGNAnakaw adopts **Tactile Hardware Minimalism ("Braun × Teenage Engineering × Nothing")**: calm, precision-engineered academic telemetry inspired by Dieter Rams' Braun instruments, Teenage Engineering hardware, and Nothing's disciplined dot-led minimalism.

## 1. Core Ethos

- **Calm simplicity first**: Never add decorative filler text, redundant eyebrows, marketing subtitles, pill badges, or visual clutter. Every pixel must carry signal or provide breathing room.
- **Physical materiality over decoration**: Depth and spirit come from industrial surfaces — matte housings, `1px` top light-catch specular edges (dark mode), warm ceramic bevels (light mode), recessed wells, and backlit Signal Orange `#FF6B00` LED focal points.
- **Dynamic dual-theme discipline**: Always consume colors via `useTheme()` from `@/theme/useTheme`. Never hardcode dark-only Tailwind color classes (`bg-bg`, `bg-surface`, `text-text-primary`, etc.) on surfaces or text that must adapt between Dark and Light modes.

## 2. Dual Palettes

Consume via `const { mode, isDark, palette } = useTheme();`.

### Dark Mode — "Anodized Obsidian" (`themeMode === 'dark'`)

| Token             | Value                    | Role                                           |
| :---------------- | :----------------------- | :--------------------------------------------- |
| `background`      | `#0A0C0F`                | Anodized chassis background                    |
| `surface`         | `#141820`                | Raised matte housing (`TactileCard`)           |
| `elevated`        | `#1C222E`                | Raised mechanical thumb / active control       |
| `well`            | `#0E1117`                | Recessed hardware slot / input well            |
| `specular`        | `rgba(255,255,255,0.09)` | `1px` top light-catch edge on raised housings  |
| `border`          | `rgba(255,255,255,0.05)` | Hairline housing seam                          |
| `hairline`        | `#1B202A`                | Structural divider rule                        |
| `textPrimary`     | `#F4F6F8`                | Primary ink                                    |
| `textMuted`       | `#7E8A9D`                | Secondary labels & metadata                    |
| `textDim`         | `#4D5768`                | Inactive icons & tertiary captions             |
| `accent`          | `#FF6B00`                | Signal Orange LED focal point & primary keycap |
| `accentSecondary` | `#FF9E44`                | Warm secondary highlight                       |
| `onAccent`        | `#FFFFFF`                | High-contrast ink on Signal Orange keycaps     |
| `onTrack`         | `#22C55E`                | On-track status LED                            |
| `bufferZone`      | `#F59E0B`                | Buffer / caution status LED                    |
| `atRisk`          | `#EF4444`                | At-risk / critical status LED                  |

### Light Mode — "Braun Warm Ceramic" (`themeMode === 'light'`)

| Token             | Value                    | Role                                           |
| :---------------- | :----------------------- | :--------------------------------------------- |
| `background`      | `#F2F0EA`                | Warm ceramic chassis                           |
| `surface`         | `#FAF9F5`                | Raised matte ceramic housing (`TactileCard`)   |
| `elevated`        | `#FFFFFF`                | Raised mechanical thumb / active control       |
| `well`            | `#E7E4DA`                | Recessed hardware slot / input well            |
| `specular`        | `rgba(255,255,255,0.85)` | Crisp top ceramic light-catch edge             |
| `border`          | `#E3DFD3`                | Crisp subtle ceramic seam                      |
| `hairline`        | `#DDD8CA`                | Structural divider rule                        |
| `textPrimary`     | `#141619`                | Graphite ink                                   |
| `textMuted`       | `#646A74`                | Secondary labels & metadata                    |
| `textDim`         | `#949AA4`                | Inactive icons & tertiary captions             |
| `accent`          | `#FF6B00`                | Signal Orange LED focal point & primary keycap |
| `accentSecondary` | `#E55A00`                | Warm secondary highlight                       |
| `onAccent`        | `#FFFFFF`                | High-contrast ink on Signal Orange keycaps     |
| `onTrack`         | `#16A34A`                | On-track status LED                            |
| `bufferZone`      | `#D97706`                | Buffer / caution status LED                    |
| `atRisk`          | `#DC2626`                | At-risk / critical status LED                  |

## 3. Typography Rules

- **Headings & UI copy**: `BricolageGrotesque` (`font-sans`, `font-sans-medium`, `font-sans-semibold`, `font-sans-bold`). Calm, clean, generous line-height, tight tracking on screen titles.
- **Numbers & telemetry**: `IBMPlexMono` (`font-mono`, `font-mono-medium`, `font-mono-semibold`, `font-mono-bold`) **strictly** for GWAs, grades, point budgets, percentages, scores, countdowns, and unit counts. Use `tabular-nums` alignment where numbers stack vertically.

## 4. Signature Tactile Primitives (`src/components/ui/*`)

- **`TactileCard`**: Matte hardware housing (`rounded-2xl`) with `palette.surface` fill, `palette.border` perimeter, `1px` `palette.specular` top light-catch edge, and subtle ceramic depth shadow in light mode. Pass `recessed` for sunken `palette.well` panels; pass `noPadding` for edge-to-edge list rows.
- **`LedDot`**: `6px` status or subject indicator LED inside a `12px` translucent outer halo (20% opacity). Use for subject identifiers, status indicators, and active states instead of noisy text badges.
- **`VernierMeter`**: Teenage Engineering / Braun **20-segment LED bar** nested inside a recessed `palette.well` slot. Lit segments glow in `accent` (`#FF6B00`), `on-track`, or `at-risk`; unlit segments rest subtly recessed. Props: `{ remaining, total, tone?: 'accent' | 'on-track' | 'at-risk' }`.
- **`SegmentSwitch`**: Recessed mechanical track (`palette.well`) with a raised tactile thumb block (`palette.elevated` in dark, `palette.surface` in light) and subtle top bevel.
- **Physical Keycap Buttons**: Primary CTAs use `palette.accent` (`#FF6B00`) with a subtle `1px` top highlight (`rgba(255,255,255,0.28)`), crisp `palette.onAccent` (`#FFFFFF`) label/icon, and `active:opacity-80` tactile feedback.
- **`ScreenHeader` & `Rule`**: Theme-aware header and `1px` structural divider (`palette.hairline` or `palette.border` when `strong`).

## 5. Motion & Chassis Texture

- **`ChassisBackground`**: Wrap every screen root in `<ChassisBackground>` instead of a flat solid `<View>`. It renders `palette.background` overlaid with a `pointerEvents="none"` SVG precision `16px` micro-dot matrix (`r="0.85"`, `5.5%` opacity) and a subtle top-center ambient specular sheen so the surface reads like bead-blasted anodized aluminum (dark) or matte ceramic (light).
- **Navigation Transitions**: Root `Stack` is wrapped in `<GestureHandlerRootView>` with smooth `slide_from_right` (`260ms`, `gestureEnabled`, `fullScreenGestureEnabled`) so back navigation never teleports; modal routes (`quick-log`) use `slide_from_bottom`; bottom `Tabs` use `animation: 'fade'`.
- **Restrained Hardware Springs**: Motion is crisp and mechanical — never bouncy or gimmicky:
  - `TactilePressable` / `TactileCard` (`onPress`): physical press-down detent (`scale: 0.985` via `withSpring({ damping: 22, stiffness: 320, mass: 0.65 })`).
  - `SegmentSwitch`: measured physical sliding thumb block (`withSpring({ damping: 22, stiffness: 280, mass: 0.7 })`).
  - `VernierMeter`: `220ms` `withTiming` segment illumination and micro-scale transition.
  - `LedDot`: optional `pulse` prop gently breathes the outer halo (`0.15 <-> 0.40` opacity) for active hero/alert indicators.
