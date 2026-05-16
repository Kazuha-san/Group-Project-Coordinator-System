---
name: ProjectSync
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#59413a'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#8d7168'
  outline-variant: '#e1bfb5'
  surface-tint: '#aa3600'
  primary: '#9b3100'
  on-primary: '#ffffff'
  primary-container: '#c1440e'
  on-primary-container: '#ffeee9'
  inverse-primary: '#ffb59c'
  secondary: '#4b41e1'
  on-secondary: '#ffffff'
  secondary-container: '#645efb'
  on-secondary-container: '#fffbff'
  tertiary: '#006329'
  on-tertiary: '#ffffff'
  tertiary-container: '#007f36'
  on-tertiary-container: '#c7ffca'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbcf'
  primary-fixed-dim: '#ffb59c'
  on-primary-fixed: '#390c00'
  on-primary-fixed-variant: '#822800'
  secondary-fixed: '#e2dfff'
  secondary-fixed-dim: '#c3c0ff'
  on-secondary-fixed: '#0f0069'
  on-secondary-fixed-variant: '#3323cc'
  tertiary-fixed: '#7ffc97'
  tertiary-fixed-dim: '#62df7d'
  on-tertiary-fixed: '#002109'
  on-tertiary-fixed-variant: '#005320'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-lg:
    fontFamily: Literata
    fontSize: 36px
    fontWeight: '500'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Literata
    fontSize: 28px
    fontWeight: '500'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Literata
    fontSize: 24px
    fontWeight: '500'
    lineHeight: '1.3'
  headline-sm:
    fontFamily: Literata
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1'
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 48px
  container-max: 1280px
---

## Brand & Style
The design system is crafted for an academic environment that demands both rigorous organization and a welcoming, supportive atmosphere. The aesthetic blends **Corporate Modern** structure with a **High-Contrast/Editorial** flair, moving away from cold, clinical software interfaces toward a "scholarly digital workspace." 

The target audience consists of academic coordinators and educators who manage complex projects. The UI evokes a sense of calm authority, utilizing warm backgrounds and sophisticated serif accents to reduce digital eye strain and create a premium, tactile feel reminiscent of high-quality stationery.

## Colors
This design system utilizes a palette rooted in earth tones and academic tradition. 

- **Primary (Terracotta):** Used for the most critical actions and brand expression. It provides warmth and energy without the aggression of a standard red.
- **Secondary (Indigo):** Used for navigational elements, focus states, and secondary actions, grounding the warm palette with a classic intellectual hue.
- **Background (Cream):** The foundation of the system is #f0ece4, replacing harsh whites with a softer, more sophisticated base.
- **Success (Green):** A stable, professional green for completion states and positive feedback.
- **Text (Slate):** High-contrast slates are used instead of pure black to maintain the organic, scholarly feel.

## Typography
The typography system relies on a dual-font strategy. 

**Literata** (Serif) is reserved for headlines and editorial moments. Its medium-weight structure at 36px provides a timeless, authoritative voice. 

**Inter** (Sans-serif) handles all functional UI, body text, and labeling. It provides maximum legibility for data-heavy coordinator tasks. On mobile devices, large headlines scale down to 28px to maintain readability and prevent awkward line breaks.

## Layout & Spacing
The layout follows a **Fixed Grid** model on desktop, centering content within a 1280px container to keep information density manageable. 

- **Desktop:** 12-column grid with 24px gutters and 48px outer margins. 
- **Tablet:** 8-column grid with 24px gutters and 32px outer margins.
- **Mobile:** 4-column grid with 16px gutters and 16px outer margins.

Spacing follows a 4px baseline shift, but layout-level rhythm is built on multiples of 8px (8, 16, 24, 32, 48, 64) to ensure vertical harmony between disparate content blocks.

## Elevation & Depth
Depth is created through **Tonal Layers** and **Low-Contrast Outlines** rather than aggressive shadows. 

- **Base Layer:** The warm cream background (#f0ece4) acts as the canvas.
- **Surface Layer:** Cards and containers are pure white (#ffffff) to stand out sharply against the cream.
- **Outlines:** All cards and interactive elements feature a 0.5px border in a warm-gray tone to provide definition without adding visual bulk.
- **Shadows:** Use a single, very soft "ambient" shadow for cards (y: 2px, blur: 4px, color: rgba(0,0,0,0.04)) to suggest a gentle lift off the page.

## Shapes
The shape language is "Generous and Soft." 

Large containers like cards utilize a `2xl` (16px) radius to emphasize the welcoming nature of the tool. Functional components like buttons and input fields utilize a standard `lg` (8px) radius to maintain a sense of precision and professional utility.

## Components
- **Buttons:** Primary (Terracotta), Secondary (Indigo), and Success (Green) buttons all use `rounded-lg` (8px) corners, white text, and medium font weight. They should have a subtle 1px darkening on hover.
- **Cards:** Pure white background, `rounded-2xl` (16px), 0.5px warm-gray border, and the softest possible shadow. Content inside cards should follow a 24px internal padding.
- **Input Fields:** `rounded-lg` (8px) with a warm gray border. On focus, the border should transition to Indigo-600 with a 2px soft indigo outer ring.
- **Chips:** Small, pill-shaped tags with low-saturation versions of the Indigo or Terracotta colors (e.g., Indigo-50 background with Indigo-600 text) for categorization.
- **Lists:** Clean rows with a 0.5px bottom border (warm-gray). Use `inter` body-md for list items and `literata` headline-sm for section headers within lists.
- **Academic Calendars:** High-density components should use the secondary Indigo for date highlights and primary Terracotta for "today" markers.