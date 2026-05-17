const html = `<!DOCTYPE html>

<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Entry</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
  tailwind.config = {
    darkMode: "class",
    theme: {
      extend: {
        "colors": {
                "on-tertiary-fixed-variant": "#653e00",
                "on-surface-variant": "#464554",
                "secondary-fixed-dim": "#4edea3",
                "primary-fixed": "#e1e0ff",
                "error-container": "#ffdad6",
                "on-error-container": "#93000a",
                "surface-dim": "#d8dadc",
                "primary-fixed-dim": "#c0c1ff",
                "surface-tint": "#494bd6",
                "tertiary": "#825100",
                "on-surface": "#191c1e",
                "on-secondary-container": "#00714d",
                "background": "#f7f9fb",
                "on-primary-fixed-variant": "#2f2ebe",
                "on-secondary-fixed": "#002113",
                "on-tertiary-fixed": "#2a1700",
                "on-secondary-fixed-variant": "#005236",
                "on-secondary": "#ffffff",
                "on-primary-fixed": "#07006c",
                "on-primary": "#ffffff",
                "secondary": "#006c49",
                "inverse-primary": "#c0c1ff",
                "surface-container-highest": "#e0e3e5",
                "surface-container": "#eceef0",
                "surface-container-low": "#f2f4f6",
                "error": "#ba1a1a",
                "tertiary-fixed-dim": "#ffb95f",
                "surface": "#f7f9fb",
                "primary": "#4648d4",
                "tertiary-container": "#a36700",
                "surface-container-high": "#e6e8ea",
                "on-primary-container": "#fffbff",
                "on-tertiary-container": "#fffbff",
                "surface-variant": "#e0e3e5",
                "on-error": "#ffffff",
                "surface-bright": "#f7f9fb",
                "secondary-fixed": "#6ffbbe",
                "primary-container": "#6063ee",
                "outline": "#767586",
                "inverse-on-surface": "#eff1f3",
                "on-background": "#191c1e",
                "inverse-surface": "#2d3133",
                "secondary-container": "#6cf8bb",
                "outline-variant": "#c7c4d7",
                "tertiary-fixed": "#ffddb8",
                "on-tertiary": "#ffffff",
                "surface-container-lowest": "#ffffff"
        },
        "borderRadius": {
                "DEFAULT": "0.25rem",
                "lg": "0.5rem",
                "xl": "0.75rem",
                "full": "9999px"
        },
        "spacing": {
                "margin-mobile": "16px",
                "base-unit": "4px",
                "gutter": "24px",
                "card-padding": "24px",
                "margin-desktop": "32px"
        },
        "fontFamily": {
                "headline-md": [
                        "Sora"
                ],
                "headline-lg-mobile": [
                        "Sora"
                ],
                "body-md": [
                        "Sora"
                ],
                "body-lg": [
                        "Sora"
                ],
                "headline-xl": [
                        "Sora"
                ],
                "headline-lg": [
                        "Sora"
                ],
                "label-md": [
                        "Sora"
                ]
        },
        "fontSize": {
                "headline-md": [
                        "20px",
                        {
                                "lineHeight": "1.4",
                                "fontWeight": "600"
                        }
                ],
                "headline-lg-mobile": [
                        "20px",
                        {
                                "lineHeight": "1.3",
                                "fontWeight": "600"
                        }
                ],
                "body-md": [
                        "14px",
                        {
                                "lineHeight": "1.5",
                                "fontWeight": "400"
                        }
                ],
                "body-lg": [
                        "16px",
                        {
                                "lineHeight": "1.6",
                                "fontWeight": "400"
                        }
                ],
                "headline-xl": [
                        "32px",
                        {
                                "lineHeight": "1.2",
                                "letterSpacing": "-0.02em",
                                "fontWeight": "600"
                        }
                ],
                "headline-lg": [
                        "24px",
                        {
                                "lineHeight": "1.3",
                                "fontWeight": "600"
                        }
                ],
                "label-md": [
                        "12px",
                        {
                                "lineHeight": "1",
                                "letterSpacing": "0.05em",
                                "fontWeight": "600"
                        }
                ]
        }
},
    },
  }
</script>
<style>
    .glass-effect {
        background: rgba(255, 255, 255, 0.7);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(255, 255, 255, 0.5);
    }
    .soft-shadow {
        box-shadow: 0px 10px 30px rgba(0,0,0,0.05);
    }
</style>
</head>
<body class="bg-background text-on-surface font-body-md antialiased min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
<!-- Background Gradient Blobs for depth -->
<div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-fixed-dim opacity-30 blur-[100px] z-0"></div>
<div class="absolute bottom-[-10%] right-[-10%] w-[30%] h-[40%] rounded-full bg-secondary-fixed opacity-30 blur-[100px] z-0"></div>
<!-- Minimal Header for Entry flow -->
<header class="fixed top-0 left-0 w-full h-[56px] flex items-center justify-between px-6 z-50 glass-effect border-b border-surface-variant">
<div class="flex items-center gap-3">
<img alt="ProjectSync Logo" class="w-8 h-8 rounded-lg object-cover" data-alt="A small square icon with a node-graph or star-topology symbol, slightly rounded. It features an indigo background with bright white interconnected nodes, suggesting connectivity and synchronization in a modern, clean, light-mode corporate tech aesthetic." src="https://lh3.googleusercontent.com/aida/ADBb0ujbFg2pyWBSzqTbd3kyIMbw-Na50v2UmWyQmXNO90zR7Hbsgj5SNLg4iyaaagh2tecqFPJplfxuq5LoC4NsC7PetjF1mPtxli2bN2IET3Z1R557BvDvd09ehU4FXW7nJfpzN60Y3HFcKi_FMHJWxB1gx-_YiySWmhcaAxhG-Btz3Xz-b-LyTtP02C_Kn8jtQtjNyH1rzFcjCKRG_i7EOeSP60GeSorxfu4fONRtRTJOe60QmoTfrDl5iU2J"/>
<span class="font-headline-md text-[18px] tracking-tight">Nexus</span>
</div>
<a class="text-sm font-semibold text-primary hover:text-on-primary-fixed-variant transition-colors flex items-center gap-1" href="#">Build with Nexus <span class="material-symbols-outlined text-[16px]" data-icon="north_east">north_east</span></a>
</header>
<main class="w-full max-w-[420px] px-margin-mobile md:px-0 z-10 flex flex-col items-center pt-20 pb-10">
<!-- Hero Copy -->
<div class="text-center mb-8 flex flex-col items-center">
<div class="flex items-center gap-3 mb-4">
<div class="h-px w-8 bg-outline-variant"></div>
<span class="font-label-md text-outline uppercase tracking-widest text-[10px]">AI Project Coordination</span>
<div class="h-px w-8 bg-outline-variant"></div>
</div>
<h1 class="font-headline-xl text-[30px] mb-3 text-on-surface">Do your best work with your team</h1>
<p class="text-[13px] text-on-surface-variant max-w-[280px]">AI-powered group project coordinator for student teams.</p>
<!-- Social Proof -->
<div class="mt-6 flex items-center gap-3">
<div class="flex -space-x-3">
<img alt="Avatar 1" class="w-8 h-8 rounded-full border-2 border-background object-cover" data-alt="A close-up portrait of a young professional woman with natural makeup, looking directly at the camera with a subtle smile. The lighting is soft and bright, fitting a modern light-mode corporate aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuCE_AIn8e3Wc2qtX3xYePo7PoCK9NWI2V0OS6LPJ53WxwE9-2DlzUlIiaGeLOfkPipzrVlWOZPtUF5-cAly2hM_cu5DX759xif9TZOH9uRI3j9Y6z6O-N9rVPrqv_dwESpZs6skOcGnQSIBCNmmTx5p_IuRafZexLgypkFz7od2-J1_f2I8_CL_89DwzU7olfSmQvST4x83LuuoCLVuVaunOqzRvM1LBTqdDhierSEz55ctV2_OI5-fZkBL4Lv6Cy2SKWEW0QH8Ct8W"/>
<img alt="Avatar 2" class="w-8 h-8 rounded-full border-2 border-background object-cover" data-alt="A headshot of a young man with short dark hair and a light beard, outdoors with a blurred background. The image is bright and professional, suitable for a tech company's user avatar in a light-themed interface." src="https://lh3.googleusercontent.com/aida-public/AB6AXuARAJ71Hnw8LoUZ2kNNid0nHnk9rEqCEUOm4btqHT-Z2dVLV9J5c4RpLuOb6uzi5MKHERgoUDnE6z3UvcTVGaA57xuJuNUz1jnH3UIbn8eHAjQcu2lUyX7wLUSQXYjgFiUUMeJqS3YOTO2CXWpjoFzbHDPN7840ElyjeRG1h1kihbNRVeGofOCee1roJOc4xBGikmOo3BorI4r4qEGcOquLnj3dSejN9vPH3XBiZV89-GR-ePcRa7tEPgRQGvW4IVPMo9i-qhaCMMzV"/>
<img alt="Avatar 3" class="w-8 h-8 rounded-full border-2 border-background object-cover" data-alt="A smiling young woman with dark hair pulled back, wearing a light-colored top. The background is a soft, out-of-focus light grey, creating a clean, modern corporate feel typical of premium user interface avatars." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDhaPY5Gpsst74N71T8E1VrB0K0mVd5EgL4oWD9HC3nmsTW5OWkF5lbW0OKQzw_GXJwW6pwdCRS1jzqlXUxL6wyud8FVkb_u0Bv3YAlGY1rLbz9wYFik8G3RSs31S_QLQBOl3cqLXXoxx9lPo8pqwzwxCc2CKuRgimsHcIj9uB4oD8RTQ_11KFGOBngdjtBic0o16Kx0XEhCInLyjN-BIc-1Wetqb-ItLh2_4K3dHBR4Gu5KF6yAANqumiyDvMtYTqt5p_a3GKSPQS9"/>
<img alt="Avatar 4" class="w-8 h-8 rounded-full border-2 border-background object-cover" data-alt="A portrait of a smiling man with glasses and short hair, looking approachable and professional. The lighting is even and bright, highlighting a clean, modern aesthetic perfect for a collaborative software platform." src="https://lh3.googleusercontent.com/aida-public/AB6AXuB3TFX52SPRET0zK3XZtO8116eX6y6g6kOkeUUME_zflYHwF30wOjN4wnshnb03t9yQJYgiRe7vUVRnPKmR5g6XEYxSyr06tJxzk7f1ThHaddBDJhT0cSp3Wtx_r1uCwRzLRh4AlASYHlp56SWbD4DeU94WY1khhq2VCqY7eO1u0C86nPtOeh_rDudhvxOaBs77HPWS5nlGNzCJe8DfeNtdkW81tQNyKOXp6hBi-yUS9_u0hfF-Hux6tlI93Ux4thJo8B5h46fGwDzj"/>
</div>
<span class="text-xs font-medium text-on-surface-variant">2,400+ students</span>
</div>
</div>
<!-- Auth Bento Card -->
<div class="w-full bg-surface-container-lowest rounded-xl p-card-padding soft-shadow border border-surface-container flex flex-col gap-5">
<div class="flex flex-col gap-2">
<input aria-label="Email Address" class="w-full h-12 px-4 rounded-lg bg-surface-container-low border-none focus:ring-2 focus:ring-primary text-sm placeholder:text-outline transition-all" placeholder="Enter your email address" type="email"/>
<button class="w-full h-12 rounded-lg bg-surface-variant text-outline font-semibold text-sm flex items-center justify-center transition-transform hover:scale-[1.02] cursor-not-allowed" disabled="">
                    Continue with email
                </button>
</div>
<div class="flex items-center gap-3">
<div class="flex-1 h-px bg-surface-container-high"></div>
<span class="text-xs text-outline font-medium uppercase">or</span>
<div class="flex-1 h-px bg-surface-container-high"></div>
</div>
<button class="w-full h-12 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-semibold text-sm flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors">
<svg fill="none" height="18" viewbox="0 0 18 18" width="18" xmlns="http://www.w3.org/2000/svg">
<path d="M17.64 9.20455C17.64 8.56636 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z" fill="#4285F4"></path>
<path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4205 9 14.4205C6.65591 14.4205 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853"></path>
<path d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29H0.957275V9.62182C0.347727 10.8286 0 12.18 0 13.6218V13.6218L3.96409 10.71Z" fill="#FBBC05"></path>
<path d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z" fill="#EA4335"></path>
</svg>
                Continue with Google
            </button>
<p class="text-[11px] text-outline text-center leading-relaxed mt-2">
                By continuing, you agree to our <a class="underline hover:text-on-surface-variant" href="#">Terms</a> and <a class="underline hover:text-on-surface-variant" href="#">Privacy Policy</a>
</p>
</div>
</main>
</body></html>`;
export default html;