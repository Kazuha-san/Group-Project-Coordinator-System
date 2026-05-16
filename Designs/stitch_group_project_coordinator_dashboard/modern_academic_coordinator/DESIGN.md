---
name: Modern Academic Coordinator
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#464555'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#515f74'
  on-secondary: '#ffffff'
  secondary-container: '#d5e3fc'
  on-secondary-container: '#57657a'
  tertiary: '#7e3000'
  on-tertiary: '#ffffff'
  tertiary-container: '#a44100'
  on-tertiary-container: '#ffd2be'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#d5e3fc'
  secondary-fixed-dim: '#b9c7df'
  on-secondary-fixed: '#0d1c2e'
  on-secondary-fixed-variant: '#3a485b'
  tertiary-fixed: '#ffdbcc'
  tertiary-fixed-dim: '#ffb695'
  on-tertiary-fixed: '#351000'
  on-tertiary-fixed-variant: '#7b2f00'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  title-lg:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-max: 1440px
  sidebar-width: 280px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 32px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
---

## Brand & Style
The design system is engineered for academic efficiency and administrative clarity. It targets students and project coordinators who require a high-functioning dashboard to manage complex workflows without cognitive overload. 

The aesthetic is **Corporate / Modern**, leaning into a minimalist "SaaS" feel that prioritizes information architecture over decorative elements. The emotional response is intended to be calm, organized, and professional—utilizing expansive white space and a structured typographic scale to make academic coordination feel manageable and systematic.

## Colors
This design system utilizes a high-clarity palette rooted in the **Slate** and **Indigo** scales. 

- **Primary (Indigo-600):** Reserved for high-priority actions, active navigation states, and progress indicators. It serves as the primary "focus" color.
- **Neutral (Slate-900):** Used for primary headings and body text to ensure maximum legibility and a grounded, authoritative feel.
- **Secondary (Slate-600):** Applied to supporting text, icons, and non-active UI elements to create a clear visual hierarchy.
- **Background (Slate-50):** A cool-toned off-white that reduces glare and provides subtle contrast against white surface containers.
- **Surface (White):** Used for cards, sidebars, and input fields to lift content off the background.

## Typography
**Inter** is the sole typeface for the design system, selected for its exceptional legibility in data-dense environments. 

The typographic system relies on weight and color contrast rather than font variety. Headlines use a **SemiBold (600)** or **Bold (700)** weight with slightly tightened letter-spacing to maintain a modern, professional appearance. Body text uses a standard **Regular (400)** weight. Functional labels and small metadata use **Medium (500)** to ensure they remain readable even at smaller scales (12px).

## Layout & Spacing
The design system employs a **Fluid Grid** model within a fixed-width container for desktop.

- **Sidebar:** A fixed 280px navigation column on the left.
- **Main Content:** A fluid area that adapts between the sidebar and the right edge of the screen, utilizing a 12-column system.
- **Rhythm:** An 8px base unit (0.5rem) governs all padding and margins. Vertical stacking of elements should follow the `stack` tokens (8px, 16px, 24px) to maintain a consistent vertical rhythm.
- **Mobile Adaptivity:** On mobile devices, the sidebar collapses into a hamburger menu, and horizontal margins shrink to 16px to maximize screen real estate for task lists and project cards.

## Elevation & Depth
Depth in the design system is achieved through a combination of **Tonal Layers** and **Ambient Shadows**.

- **Level 0 (Background):** Slate-50. The lowest plane, used for the main application canvas.
- **Level 1 (Surfaces):** White surfaces with a `1px` crisp border in Slate-200. This is the primary elevation for cards and the top bar.
- **Level 2 (Interactive):** Elements that require a "lift" (like hovered cards or active dropdowns) use a subtle shadow: `0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)`.
- **Level 3 (Overlays):** Modals and flyouts use a more pronounced shadow to distinguish them from the main UI: `0 10px 15px -3px rgba(0, 0, 0, 0.1)`.

## Shapes
The shape language is defined by **Rounded (0.5rem / 8px)** corners. This provides a approachable yet structured feel that bridges the gap between clinical professionalism and student-friendly accessibility.

- **Standard Elements:** Buttons, input fields, and small cards use the base 0.5rem radius.
- **Large Containers:** Dashboard widgets and primary layout sections use `rounded-lg` (1rem) to create a clear "containerized" look.
- **Status Pills:** Use a full pill-shape (9999px) to differentiate them from interactive buttons.

## Components
Consistent implementation of these components ensures the dashboard remains intuitive:

- **Sidebar Navigation:** Use a vertical list of items. Active states should feature a Slate-50 background or a 4px Indigo-600 left-border indicator. Icons should be Slate-400 (inactive) and Indigo-600 (active).
- **Cards:** White surface, Slate-200 border, and `shadow-sm`. Use for project summaries, student profiles, and upcoming deadlines.
- **Primary Buttons:** Indigo-600 background with white text. Use `fontWeight: 500` and `px-4 py-2`.
- **Input Fields:** White background, Slate-300 border. On focus, transition to an Indigo-600 border with a subtle Indigo-100 outer glow (ring).
- **Progress Bars:** Use a Slate-200 track with an Indigo-600 fill to indicate project completion status.
- **Top Bar:** A persistent white surface with a bottom-border in Slate-200. Houses the breadcrumbs/page title and the user profile dropdown.