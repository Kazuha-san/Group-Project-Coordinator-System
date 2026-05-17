const html = `<!DOCTYPE html>

<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>My Nexus Projects</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
  tailwind.config = {
    darkMode: "class",
    theme: {
      extend: {
        "colors": {
                "on-tertiary-fixed-variant": "#92400e",
                "on-surface-variant": "#464554",
                "secondary-fixed-dim": "#4edea3",
                "primary-fixed": "#e1e0ff",
                "error-container": "#ffdad6",
                "on-error-container": "#93000a",
                "surface-dim": "#d8dadc",
                "primary-fixed-dim": "#c0c1ff",
                "surface-tint": "#494bd6",
                "tertiary": "#d97706",
                "on-surface": "#191c1e",
                "on-secondary-container": "#00714d",
                "background": "#f7f9fb",
                "on-primary-fixed-variant": "#2f2ebe",
                "on-secondary-fixed": "#002113",
                "on-tertiary-fixed": "#78350f",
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
                "tertiary-fixed-dim": "#fcd34d",
                "surface": "#f7f9fb",
                "primary": "#4648d4",
                "tertiary-container": "#fff4e5",
                "surface-container-high": "#e6e8ea",
                "on-primary-container": "#fffbff",
                "on-tertiary-container": "#d97706",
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
                "tertiary-fixed": "#fef3c7",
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
  body {
    font-family: 'Sora', sans-serif;
    background-color: theme('colors.background');
    color: theme('colors.on-background');
  }
  .bento-card {
    background-color: theme('colors.surface-container-lowest');
    border: 1px solid theme('colors.surface-container-low');
    box-shadow: 0px 4px 20px rgba(0,0,0,0.03);
    border-radius: theme('borderRadius.xl');
    padding: theme('spacing.card-padding');
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .bento-card:hover {
    transform: translateY(-2px);
    box-shadow: 0px 8px 30px rgba(0,0,0,0.06);
  }
  .glass-header {
    background: rgba(255, 255, 255, 0.8);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid theme('colors.surface-container-low');
  }
  .progress-track {
    background-color: theme('colors.primary');
    opacity: 0.1;
  }
  .btn-primary-outline {
    border: 1px solid theme('colors.primary');
    color: theme('colors.primary');
    background-color: transparent;
    transition: all 0.2s ease;
  }
  .btn-primary-outline:hover {
    background-color: theme('colors.primary-fixed');
    transform: scale(1.02);
  }
</style>
</head>
<body class="min-h-screen relative">
<!-- Top Navigation -->
<header class="glass-header sticky top-0 z-50 flex items-center justify-between px-margin-desktop py-4">
<div class="flex items-center gap-3">
<img alt="Nexus Logo" class="size-8 rounded-lg" data-alt="ProjectSync logo mark: a small square icon with a node-graph/star-topology symbol, slightly rounded. Indigo background with white nodes. The style should be modern, minimalist, and perfectly fit a professional dashboard application." src="https://lh3.googleusercontent.com/aida/ADBb0ujbFg2pyWBSzqTbd3kyIMbw-Na50v2UmWyQmXNO90zR7Hbsgj5SNLg4iyaaagh2tecqFPJplfxuq5LoC4NsC7PetjF1mPtxli2bN2IET3Z1R557BvDvd09ehU4FXW7nJfpzN60Y3HFcKi_FMHJWxB1gx-_YiySWmhcaAxhG-Btz3Xz-b-LyTtP02C_Kn8jtQtjNyH1rzFcjCKRG_i7EOeSP60GeSorxfu4fONRtRTJOe60QmoTfrDl5iU2J"/>
<h1 class="text-headline-lg font-bold text-on-background">Nexus</h1>
</div>
<div class="flex items-center gap-6">
<button class="relative text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined" data-icon="notifications">notifications</span>
<span class="absolute top-0 right-0 size-2 bg-error rounded-full"></span>
</button>
<div class="h-6 w-[1px] bg-outline-variant"></div>
<button class="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-2">
<span class="material-symbols-outlined" data-icon="logout">logout</span>
<span class="text-body-md font-medium">Logout</span>
</button>
<img alt="User Avatar" class="size-10 rounded-full object-cover border-2 border-surface-container" data-alt="A highly professional and modern portrait of a woman serving as an avatar in a clean, minimal UI. She looks directly at the camera with a neutral, pleasant expression. The background is a soft, completely out-of-focus studio setting. The lighting is bright, natural, and flattering, typical of high-end corporate headshots." src="https://lh3.googleusercontent.com/aida-public/AB6AXuC9ipTh_EzFL9jMXOReQtNxeoUxSKBomG2ZWSOoAXqW0gQifBL5oBBRKNDYQnIxJimbj0cZ1ULTm7zl7KFr8ekdHiitDhBhBn3PDmCJPa4s15IMiNmeU6QFfkYHB3VBlUiW-07SvolspiX6wwT5ldgKgQXuZkNX6RwcmajdEX5ayefNqK78xogA1X_KzKLf5MtIQKhyO7ePfrHPp2S33zpf7lLX575mrJVvCT0KErn9PLGQwQU_ghtoUXA2Nch5zKpCb_ZRtG8frrFD"/>
</div>
</header>
<main class="max-w-[1440px] mx-auto px-margin-mobile md:px-margin-desktop py-8 pb-32">
<div class="flex justify-between items-center mb-8">
<h2 class="text-[22px] font-medium text-on-background">My Projects</h2>
<div class="flex gap-2">
<button class="px-4 py-2 bg-surface-container-low text-on-surface rounded-full text-body-md font-medium hover:bg-surface-container transition-colors">All</button>
<button class="px-4 py-2 text-on-surface-variant rounded-full text-body-md hover:bg-surface-container-lowest transition-colors">Active</button>
<button class="px-4 py-2 text-on-surface-variant rounded-full text-body-md hover:bg-surface-container-lowest transition-colors">Completed</button>
</div>
</div>
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
<!-- Project Card 1 -->
<div class="bento-card flex flex-col gap-6">
<div class="flex justify-between items-start">
<div class="flex-1 min-w-0 pr-4">
<h3 class="text-[17px] font-medium text-on-background truncate">Design System Revamp</h3>
<p class="font-mono text-[12px] text-outline truncate mt-1">github.com/acme/design-system</p>
</div>
<span class="px-3 py-1 bg-primary-fixed text-on-primary-fixed-variant rounded-full text-label-md shrink-0">Leader</span>
</div>
<div class="flex flex-col gap-2">
<div class="flex justify-between items-center">
<span class="text-body-md font-medium text-on-surface-variant">Progress</span>
<span class="text-body-md font-semibold text-primary">75%</span>
</div>
<div class="h-2 rounded-full relative bg-primary-fixed-dim">
<div class="absolute top-0 left-0 h-full bg-primary rounded-full" style="width: 75%"></div>
</div>
</div>
<div class="flex justify-between items-center mt-auto">
<div class="flex -space-x-3">
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 1" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCp8nKjr_yTq390UaE1JmruZaJxpVl6RXh7iiNYuq_ZECBEfSjxNLZcwtB77enioILpxw5WgMVR7Bg8gwnX5nVDbkg0FQorEg1H6uZy0LBTjDxk7BfsIX9sBe6Xb5Jw_7JXUcC7dN0P9HXIdteTVA4LfQBMvCgvYJHhu3tVQeysQwWMa11CG1QhDWqjTBwOEtrpNNQz3yIhnaec1LZx5CvsLf-sdNZ5FWdmpc5fbCGZYJjmsGiSZR_726c-JrNzUj636MOPHcd9adlE"/>
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 2" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDhIrhX1H7xaG1VhA57tzJGUDlGbfobj3vFETaSSRCB_50Z_M_-sfacLpvYo9LFHauR47YIX-GnVZ55w0CHeid-yZG7SlEY2hAMPyrvH8wRDpRWWSKSUFW6dsmaZ_E-1ce8NptKyhbGmxb1u0qkgPwDBcBjeU6h3eE2NxvLPF9Tlsl0SS41Lfba_J9RT8H0SzVoCp1YXFcevJ0G8nTe6wTDwRTNjGGJFthvUaXZlEbKukd_W_IatteSpV-57jBmW5zx6XtvXV1zR1ss"/>
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 3" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBklLaKqkNY5xR4J9-rYFaLe5E0109bpijxNnZvBpFk1DgKIEsx1J-Oc1BVQK6r584v36xVp4n2apCKfTBQM6MiiOdKwjHEn7WnfJyS81GgWRUEjWuOo1yugTwx7fBzTetJJQ6X_bM3At1222IJicO7WMCpQ_zWTPaQeZJA2n31bD4JusE4YRyUr7Ck1l5VRww2f9r8VtNjvlPyyui3riYZHp5-sVjl4bke0JdWhdc11NcsO9SRtogUEtJVuY-BUkPoWuwP9YTlCnfZ"/>
<div class="size-8 rounded-full border-2 border-surface-container-lowest bg-surface-container flex items-center justify-center text-label-md text-on-surface-variant z-10 relative">+2</div>
</div>
<span class="text-[12px] font-medium text-error flex items-center gap-1">
<span class="material-symbols-outlined text-[14px]" data-icon="schedule">schedule</span>
          Due in 3 days
        </span>
</div>
<button class="w-full btn-primary-outline rounded-lg py-2.5 text-body-md font-medium flex justify-center items-center gap-2">
        Open Dashboard
        <span class="material-symbols-outlined text-[18px]" data-icon="arrow_forward">arrow_forward</span>
</button>
</div>
<!-- Project Card 2 -->
<div class="bento-card flex flex-col gap-6">
<div class="flex justify-between items-start">
<div class="flex-1 min-w-0 pr-4">
<h3 class="text-[17px] font-medium text-on-background truncate">Marketing Landing Page</h3>
<p class="font-mono text-[12px] text-outline truncate mt-1">github.com/acme/marketing-site</p>
</div>
<span class="px-3 py-1 bg-surface-container-high text-on-surface rounded-full text-label-md shrink-0">Member</span>
</div>
<div class="flex flex-col gap-2">
<div class="flex justify-between items-center">
<span class="text-body-md font-medium text-on-surface-variant">Progress</span>
<span class="text-body-md font-semibold text-primary">40%</span>
</div>
<div class="h-2 rounded-full relative bg-primary-fixed-dim">
<div class="absolute top-0 left-0 h-full bg-primary rounded-full" style="width: 40%"></div>
</div>
</div>
<div class="flex justify-between items-center mt-auto">
<div class="flex -space-x-3">
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 4" src="https://lh3.googleusercontent.com/aida-public/AB6AXuA0eicmpjkeGuL5xKqHAi3yRE_rTCWf3JU2n4EQwd64yCIuQXUGaAYJZSdwb1tsH4GGqO7_gojN-sCvv5OVCu1YfkL1KTaUC0gKGdvxj52FHafJXtGpcPgVKF1CgysysWiuc7nQQOi8SpjlaT3me4M8pfbJ7QKv6Gf_u1HlTVwScAAxgmT6AIoI6EFE-iMa-qd87w1B3EEO2neN8WDmRWgK67zGrFH-cjYMgBqi6hai93Ev_oqzITJZJG9jjFwOXNt4HQ0m5NCGXFwr"/>
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 1" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDofCKrw20mpbJHh9ZzBxzezd3RAx2mBQteueQu4cLaEsYoxC5IwcwywAwP9UI5byga5_7WFnX7LqFvecdqrNCoa0q1WGCPiJ1WfzE3g92aakdK9_tQuRHrBbA5QAtUNSW-gDPUcQsIHsvjz3j160RDMD4hM-j9ZqYUx2tdXGwd4LduTvfgVzvP2Jh2JaC7I47kf5cLdOTJHXP2-oc9FZ6Yd1ode9XZG0hRtrxgXIXNjDEmdrfFTs-lPvrvpDMOwV1JlMohayAjf_Tw"/>
</div>
<span class="text-[12px] font-medium text-secondary flex items-center gap-1">
<span class="material-symbols-outlined text-[14px]" data-icon="schedule">schedule</span>
          Due in 14 days
        </span>
</div>
<button class="w-full btn-primary-outline rounded-lg py-2.5 text-body-md font-medium flex justify-center items-center gap-2">
        Open Dashboard
        <span class="material-symbols-outlined text-[18px]" data-icon="arrow_forward">arrow_forward</span>
</button>
</div>
<!-- Project Card 3 -->
<div class="bento-card flex flex-col gap-6">
<div class="flex justify-between items-start">
<div class="flex-1 min-w-0 pr-4">
<h3 class="text-[17px] font-medium text-on-background truncate">Mobile App V2 Analytics</h3>
<p class="font-mono text-[12px] text-outline truncate mt-1">github.com/acme/app-v2</p>
</div>
<span class="px-3 py-1 bg-surface-container-high text-on-surface rounded-full text-label-md shrink-0">Member</span>
</div>
<div class="flex flex-col gap-2">
<div class="flex justify-between items-center">
<span class="text-body-md font-medium text-on-surface-variant">Progress</span>
<span class="text-body-md font-semibold text-primary">90%</span>
</div>
<div class="h-2 rounded-full relative bg-primary-fixed-dim">
<div class="absolute top-0 left-0 h-full bg-primary rounded-full" style="width: 90%"></div>
</div>
</div>
<div class="flex justify-between items-center mt-auto">
<div class="flex -space-x-3">
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 3" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCbGE09FjvvmdscAzMjXv0hqUszR1k1Tvi3S_PXW_V-cSPGcMREwkRLNio5IzIzKfdTnYRN4TMr0hg0sCLOCOR26BwefAKhpI0pfy1rHBObtuu3UlR0AIwNBKDNY4l4hwz3dMchp57sOA8bRm4uj5v0zGumNmJ4WNywEHYk7Np6NCjBjPs7Or6Amqr7HWDBErcG8EPo_RrsdnjWmeMQcc4WNI_Wjvq3-Ncd1r4U2Ynuhw9Lfk7C7-1HLvl08RUr_2riVdsvgSjEd1c9"/>
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 2" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBcZqH29ckh41U9-sJPXbcudffIzdqlrvUuhPvg4PVe3L8HNyv_PTfpQrPVkzm9CAK2Rs1_NuTA7KVAK1n2rEt39rIlzWCqzDiCBsOhs8Ye3D9gVrNPOvs7x5sOXzWZaGrMO6B8arJWlO0HGmZrDWfWnC-VzQBV9v_OIZGmeODiae3Sn2PsUR7UgEc01JnyyuU12k-KANEeYxgNWL3WL2lPCsKeztVvGrXFMyZbXG23iKmzTbR80BQmDJ-kTiEA1MYhsurjMCYLPrcH"/>
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 4" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDwF7NNbkTuqQ3HRuvswC1UyD8NSEfLsNdqW1Z_WQuTJiojC2jqhaZyAzcRohXQEIScBV4MAzrzXGvkIMsEzXbYgsT0z0_IXm4NKRKeRT1sRZSo0TVF2fe0US9Gw0ULl3YaPUZTVMVtRf4Olcb95kKKnc0rbdO4D3HZCjuKE7UIovHf0G0ZOlV4CYkp2XdAe_eqRTZZJqOCZC-i0Id20S2iHXyHZd1o_VkRs7xd89MYrSJmncYljpQszG_HluLm0DFFI2dxw0Xf1VlE"/>
<img alt="Team member" class="size-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="Avatar portrait 1" src="https://lh3.googleusercontent.com/aida-public/AB6AXuA9iuJRpNn0gURDWKSlxdrYWuo_-WxrSdf2KnscEs_sXhLR6tqnNNugZztMa2Z5b_7nsYDSdlBPlzQ0CQaze3kmBecccIU6QqdgNQz3C7pR_n_tqlsRs6_cj7dEN7_V7smZgu6tB-WFnjFXhHZPRUcS81OQwraPN5JvsxCosTgdyTueWSn6H1Yb4FbfmfJUgnoxIjOKH2_iehWJTReegOcc-GpoZzTKoiHXe2a1wBfPaPwIM7W5Ax2anPshzaFfv66itZm3h3T5gC44"/>
<div class="size-8 rounded-full border-2 border-surface-container-lowest bg-surface-container flex items-center justify-center text-label-md text-on-surface-variant z-10 relative">+4</div>
</div>
<span class="text-[12px] font-medium px-2 py-0.5 rounded-full bg-tertiary-container text-tertiary flex items-center gap-1">
<span class="material-symbols-outlined text-[14px]" data-icon="schedule">schedule</span>
          Due in 7 days
        </span>
</div>
<button class="w-full btn-primary-outline rounded-lg py-2.5 text-body-md font-medium flex justify-center items-center gap-2">
        Open Dashboard
        <span class="material-symbols-outlined text-[18px]" data-icon="arrow_forward">arrow_forward</span>
</button>
</div>
</div>
</main>
<!-- Floating Action Button -->
<button class="fixed bottom-8 right-8 size-14 rounded-full bg-primary text-on-primary shadow-[0_10px_30px_rgba(70,72,212,0.3)] hover:scale-105 transition-transform flex items-center justify-center z-50">
<span class="material-symbols-outlined text-[28px]" data-icon="add">add</span>
</button>
</body></html>`;
export default html;