---
name: Luminous Precision
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#464554'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#767586'
  outline-variant: '#c7c4d7'
  surface-tint: '#494bd6'
  primary: '#4648d4'
  on-primary: '#ffffff'
  primary-container: '#6063ee'
  on-primary-container: '#fffbff'
  inverse-primary: '#c0c1ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#825100'
  on-tertiary: '#ffffff'
  tertiary-container: '#a36700'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e1e0ff'
  primary-fixed-dim: '#c0c1ff'
  on-primary-fixed: '#07006c'
  on-primary-fixed-variant: '#2f2ebe'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  headline-xl:
    fontFamily: Sora
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Sora
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  headline-md:
    fontFamily: Sora
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Sora
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Sora
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Sora
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
  headline-lg-mobile:
    fontFamily: Sora
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.3'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base-unit: 4px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 32px
  card-padding: 24px
---

## Brand & Style

The design system is centered on "Apple-like" smoothness, balancing high-end minimalism with functional clarity. It targets professional teams and power users who value an interface that feels both like a high-performance tool and a premium hardware experience.

The visual style is **Corporate / Modern** with a strong infusion of **Glassmorphism**. Key characteristics include:
- **Aerodynamic Smoothness:** Every transition and corner feels intentionally rounded and soft.
- **Layered Depth:** Utilizing background blurs and stacked surfaces to create a clear sense of hierarchy without heavy borders.
- **Bento Logic:** Information is organized into discrete, highly structured containers that vary in size but maintain a rigorous grid alignment.

## Colors

The palette is derived from high-vibrancy accents set against an ultra-clean, clinical background.

- **Primary (Indigo):** Used for primary actions, active navigation states, and progress indicators.
- **Secondary (Teal/Green):** Reserved for positive growth metrics, success states, and completion indicators.
- **Tertiary (Amber):** Used for cautionary status, "On Hold" indicators, and secondary highlights.
- **Surface & Background:** The system uses a specific off-white (`#F8FAFC`) for the main canvas to reduce eye strain, while cards and "Bento" units use pure white (`#FFFFFF`) to pop against the background.
- **Accents:** Each functional color (Indigo, Teal, Amber) should have a 10% opacity version used for background tinting in chips and icon containers.

## Typography

This design system utilizes **Sora** exclusively to achieve a modern, geometric feel with high legibility. 

- **Headlines:** Use semi-bold weights with slight negative letter-spacing to create a "tight," premium look similar to marketing materials for high-end electronics.
- **Body:** Standardized at 14px and 16px to ensure readability within dense bento-box layouts.
- **Labels:** Use uppercase and bold weights for metadata (e.g., "VIEW ALL", "2 DAYS LEFT") to distinguish them from interactive content.

## Layout & Spacing

The layout follows a **Fluid Grid** model with a maximum width container for desktop.

- **Bento Box Philosophy:** Layouts are composed of cards with uniform internal padding. Grid items should span 1, 2, or 3 columns to create visual interest.
- **Responsive Behavior:** 
  - **Desktop (1440px+):** 12-column grid, 24px gutters, 32px side margins.
  - **Tablet (768px - 1439px):** 6-column grid, 16px gutters, 24px side margins.
  - **Mobile (<767px):** Single column stack, 16px side margins. Horizontal scrolling is permitted for "Quick Stats" chips to save vertical space.

## Elevation & Depth

Hierarchy is established through "Soft Stack" elevation rather than harsh lines.

- **Surface Tiers:** 
  - Level 0 (Background): `#F8FAFC`.
  - Level 1 (Bento Cards): White background with a subtle 1px border (`#F1F5F9`) and a soft, wide-spread shadow (0px 4px 20px rgba(0,0,0,0.03)).
  - Level 2 (Floating Modals/Menus): Background blur (20px) with 80% opacity and a more pronounced shadow (0px 10px 30px rgba(0,0,0,0.08)).
- **Glassmorphism:** Use `backdrop-filter: blur(12px)` for navigation sidebars and top bars when content scrolls underneath to maintain the feeling of physical glass layers.

## Shapes

The shape language is defined by the **ROUND_TWELVE** (12px) standard for a friendly yet sophisticated silhouette.

- **Cards & Bento Units:** 16px (`rounded-lg`) to 24px (`rounded-xl`) corner radius.
- **Buttons & Inputs:** 12px (`base`) corner radius.
- **Icons Containers:** Use a "squircle" or soft-rounded square for consistency with the overall hardware-inspired aesthetic.

## Components

- **Buttons:** Primary buttons use a solid Indigo gradient or flat fill with white text. Hover states should feature a subtle scale-up (1.02x) rather than just a color change.
- **Bento Cards:** Every card must have a consistent 24px internal padding. Titles within cards use `headline-md`.
- **Progress Bars:** Use thick (8px), rounded tracks with a high-contrast color against a 10% opacity version of the same hue for the track background.
- **Navigation (Sidebar):** Use active states that utilize a 10% opacity background tint of the primary color and a 4px vertical "pill" indicator on the leading edge.
- **Chips/Badges:** Small, highly-rounded (pill) containers with 12px font size. Use the semi-transparent background tints (e.g., light green for "Active") to keep the interface light.
- **Input Fields:** Minimalist design with only a bottom border or a very light-grey background fill, transitioning to a primary-color border on focus.