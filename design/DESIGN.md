# Global UI Design System — Bhopal City Simulator

Status: draft (baseline tokens for Slice 1)

## Visual Direction

Warm, modern **Bhopal Lakefront** palette — clean dark-slate translucent HUD panels paired with marigold-gold accents (evoking Indian warmth and auto-rickshaw heritage), emerald-green confirm/reward states, and lake-blue accents.

## Color Tokens

| Token | Hex | Usage |
|-------|-----|-------|
| `SurfaceDark` | `#121820` (15%–20% transparency) | HUD card backgrounds |
| `SurfaceStroke` | `#2E3A4A` | Crisp 1px card borders |
| `TextPrimary` | `#F5F7FA` | Main labels, currency |
| `TextSecondary` | `#B8C4D4` | Hindi subtitles, helper text |
| `AccentMarigold` | `#F59E0B` | Auto-rickshaw, active waypoint, CTA |
| `AccentEmerald` | `#10B981` | Earnings, drop-off beacon, success |
| `AccentLakeBlue` | `#38BDF8` | GPS/water accents, info toasts |
| `AccentCoral` | `#EF4444` | Errors, cancel action |

## Typography

- Primary UI font: `Enum.Font.GothamBold` (headers, numbers, currency `₹`), `Enum.Font.GothamMedium` (body, subtitles).
- Minimum readable font size on mobile: **14 px** (secondary), **16–20 px** (primary).
- Bilingual copy: English first line, compact Hindi Devanagari second line when `language == "bilingual"`.

## Layout & Mobile Safe-Area Rules

- `ScreenGui.IgnoreGuiInset = false` (respect notch/status bar safe areas) where interactive; HUD elements anchored inside safe margins (`12–16 px` padding).
- Minimum touch target: **`44 × 44 px`** for every interactive button.
- **Avoid thumbstick overlap:** Keep bottom-left (`X: 0..200, Y: bottom-200`) and bottom-right (`X: right-200, Y: bottom-200`) clear of static HUD clutter.
- Use `UISizeConstraint` and `UIAspectRatioConstraint` so panels scale gracefully across phones (`390×844` / landscape `844×390`), tablets (`1024×768`), and desktop (`1920×1080`).
