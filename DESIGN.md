---
name: DXT Portfolio
colors:
  primary: "#b8a1ff"
  secondary: "#75c1ff"
  tertiary: "#ff7654"
  neutral: "#a7a1b8"
  background: "#090d12"
  surface: "#11161e"
  on-surface: "#f0f0fa"
  outline: "#282f3c"
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
---

# DXT portfolio design

## Color roles
| Role | Color | Usage |
| --- | --- | --- |
| Background | `#090d12` | Page canvas |
| Surface | `#11161e` | Cards and panels |
| Text | `#f0f0fa` | Headings and readable text |
| Muted | `#a7a1b8` | Secondary labels |
| Lavender | `#b8a1ff` | Primary actions and focus accents |
| Cyan | `#75c1ff` | Links and small highlights |
| Ember | `#ff7654` | Intro energy effects only |
| Outline | `#282f3c` | Subtle borders |

The tokens above are ready to use as a design brief in Stitch. Stitch was unavailable for the connected account, so this palette was reviewed directly in the site styles.

## Palette
- 60% navy background and neutral surfaces
- 30% raised navy surfaces and subdued borders
- 10% lavender actions and cyan highlights
- Ember red is reserved for the opening sequence and subtle atmospheric effects.

## Layout and motion
Use an 8px spacing rhythm for layout, with smaller optical adjustments for icons and text. Keep the hero readable and the 3D scene on the right. Respect reduced-motion preferences. Pause offscreen canvases and load the Rive sample only when requested.

## Visual review
Check contrast, keyboard focus, mobile layout and consistent border weights. Keep motion tied to a purpose. Avoid repetitive decoration and preserve the visitor's route to projects, certificates and contact information.

## Component sources
- Motion-Primitives Animated Number, adapted for the project count.
- Magic UI Shimmer Button, adapted for the project link.
- Rive official vehicles sample from the Rive runtime documentation.
- Astryx Button controls playback in the optional Rive preview.
- Anime.js animates the intro title, React Spring animates the domain control, and AutoAnimate animates chat messages.

The 21st CLI search requires an authenticated account. Connect it in your own development environment if you want to source additional components.
