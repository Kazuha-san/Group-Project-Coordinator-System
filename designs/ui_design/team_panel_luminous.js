const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Team Panel</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "on-tertiary-fixed-variant": "#653e00",
                        "on-tertiary-container": "#fffbff",
                        "inverse-surface": "#2d3133",
                        "secondary-container": "#6cf8bb",
                        "surface-container": "#eceef0",
                        "background": "#f7f9fb",
                        "inverse-on-surface": "#eff1f3",
                        "surface-bright": "#f7f9fb",
                        "primary-fixed-dim": "#c0c1ff",
                        "outline-variant": "#c7c4d7",
                        "on-secondary": "#ffffff",
                        "on-error-container": "#93000a",
                        "outline": "#767586",
                        "on-tertiary-fixed": "#2a1700",
                        "error-container": "#ffdad6",
                        "tertiary-fixed": "#ffddb8",
                        "on-secondary-container": "#00714d",
                        "on-tertiary": "#ffffff",
                        "on-error": "#ffffff",
                        "secondary": "#006c49",
                        "on-secondary-fixed-variant": "#005236",
                        "on-background": "#191c1e",
                        "secondary-fixed-dim": "#4edea3",
                        "tertiary": "#825100",
                        "primary": "#4648d4",
                        "on-primary-fixed": "#07006c",
                        "surface-variant": "#e0e3e5",
                        "tertiary-container": "#a36700",
                        "surface-container-low": "#f2f4f6",
                        "on-secondary-fixed": "#002113",
                        "error": "#ba1a1a",
                        "surface-dim": "#d8dadc",
                        "secondary-fixed": "#6ffbbe",
                        "on-surface": "#191c1e",
                        "on-primary-fixed-variant": "#2f2ebe",
                        "primary-container": "#6063ee",
                        "on-primary": "#ffffff",
                        "surface-tint": "#494bd6",
                        "on-surface-variant": "#464554",
                        "inverse-primary": "#c0c1ff",
                        "surface-container-high": "#e6e8ea",
                        "tertiary-fixed-dim": "#ffb95f",
                        "surface-container-lowest": "#ffffff",
                        "surface-container-highest": "#e0e3e5",
                        "primary-fixed": "#e1e0ff",
                        "on-primary-container": "#fffbff",
                        "surface": "#f7f9fb"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "card-padding": "24px",
                        "base-unit": "4px",
                        "margin-mobile": "16px",
                        "margin-desktop": "32px",
                        "gutter": "24px"
                    },
                    "fontFamily": {
                        "label-md": ["Sora"],
                        "headline-md": ["Sora"],
                        "headline-lg-mobile": ["Sora"],
                        "headline-xl": ["Sora"],
                        "headline-lg": ["Sora"],
                        "body-md": ["Sora"],
                        "body-lg": ["Sora"]
                    },
                    "fontSize": {
                        "label-md": ["12px", { "lineHeight": "1", "letterSpacing": "0.05em", "fontWeight": "600" }],
                        "headline-md": ["20px", { "lineHeight": "1.4", "fontWeight": "600" }],
                        "headline-lg-mobile": ["20px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "headline-xl": ["32px", { "lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "600" }],
                        "headline-lg": ["24px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "body-md": ["14px", { "lineHeight": "1.5", "fontWeight": "400" }],
                        "body-lg": ["16px", { "lineHeight": "1.6", "fontWeight": "400" }]
                    }
                }
            }
        }
    </script>
<style>
        body {
            background-color: #f7f9fb;
        }
        /* Custom scrollbar to match the Apple-esque feel */
        ::-webkit-scrollbar {
            width: 6px;
            height: 6px;
        }
        ::-webkit-scrollbar-track {
            background: transparent;
        }
        ::-webkit-scrollbar-thumb {
            background: #d8dadc;
            border-radius: 9999px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: #c7c4d7;
        }
    </style>
</head>
<body class="bg-background text-on-background font-body-md min-h-screen flex">
<!-- SideNavBar -->
<nav class="h-screen w-64 fixed left-0 top-0 bg-surface/80 dark:bg-surface-dim/80 backdrop-blur-xl border-r border-outline-variant dark:border-outline/20 shadow-sm z-50 flex flex-col p-4 hidden md:flex">
<!-- Header -->
<div class="mb-8 px-4 flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-sm">
<span class="material-symbols-outlined font-bold">sync</span>
</div>
<div>
<h1 class="font-headline-md text-headline-md font-bold text-primary dark:text-primary-fixed-dim">Nexus</h1>
<p class="font-label-md text-label-md text-on-surface-variant">Student Workspace</p>
</div>
</div>
<!-- Navigation Tabs -->
<div class="flex-1 space-y-1">
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors hover:scale-[1.02] duration-200 active:scale-95 rounded-xl" href="#">
<span class="material-symbols-outlined">dashboard</span>
<span class="font-label-md text-label-md">Dashboard</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors hover:scale-[1.02] duration-200 active:scale-95 rounded-xl" href="#">
<span class="material-symbols-outlined">assignment</span>
<span class="font-label-md text-label-md">Tasks</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors hover:scale-[1.02] duration-200 active:scale-95 rounded-xl" href="#">
<span class="material-symbols-outlined">code</span>
<span class="font-label-md text-label-md">GitHub</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors hover:scale-[1.02] duration-200 active:scale-95 rounded-xl" href="#">
<span class="material-symbols-outlined">warning</span>
<span class="font-label-md text-label-md">Conflicts</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors hover:scale-[1.02] duration-200 active:scale-95 rounded-xl" href="#">
<span class="material-symbols-outlined">psychology</span>
<span class="font-label-md text-label-md">AI Insights</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-primary dark:text-primary-fixed-dim bg-primary/10 dark:bg-primary-fixed-dim/10 rounded-xl relative before:absolute before:left-0 before:w-1 before:h-6 before:bg-primary before:rounded-full hover:scale-[1.02] transition-transform duration-200 active:scale-95" href="#">
<span class="material-symbols-outlined">groups</span>
<span class="font-label-md text-label-md">Team</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors hover:scale-[1.02] duration-200 active:scale-95 rounded-xl" href="#">
<span class="material-symbols-outlined">timeline</span>
<span class="font-label-md text-label-md">Timeline</span>
</a>
</div>
<!-- CTA -->
<div class="mt-auto">
<button class="w-full py-3 px-4 bg-primary text-on-primary rounded-xl font-label-md text-label-md hover:scale-[1.02] transition-transform duration-200 active:scale-95 flex items-center justify-center gap-2 shadow-[0px_4px_20px_rgba(70,72,212,0.3)]">
<span class="material-symbols-outlined text-[18px]">add</span>
                New Project
            </button>
</div>
</nav>
<!-- TopNavBar -->
<header class="fixed top-0 right-0 left-0 md:left-64 h-16 bg-surface/80 dark:bg-surface-dim/80 backdrop-blur-xl shadow-none z-40 flex justify-between items-center px-4 md:px-8">
<div class="flex items-center md:hidden">
<span class="material-symbols-outlined text-primary cursor-pointer">menu</span>
</div>
<div class="flex-1 flex justify-start items-center ml-4 md:ml-0">
<div class="relative w-full max-w-md hidden md:block">
<span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
<input class="w-full bg-surface-container-low border-none rounded-full py-2 pl-10 pr-4 text-body-md font-body-md focus:ring-2 focus:ring-primary focus:bg-surface outline-none transition-all" placeholder="Search team members..." type="text"/>
</div>
</div>
<div class="flex items-center gap-4">
<button class="text-on-surface-variant dark:text-outline hover:bg-surface-container-high dark:hover:bg-surface-container-highest rounded-full p-2 transition-all active:scale-90 duration-200 relative">
<span class="material-symbols-outlined">notifications</span>
<span class="absolute top-2 right-2 w-2 h-2 bg-error rounded-full"></span>
</button>
<button class="text-on-surface-variant dark:text-outline hover:bg-surface-container-high dark:hover:bg-surface-container-highest rounded-full p-2 transition-all active:scale-90 duration-200">
<span class="material-symbols-outlined">settings</span>
</button>
<img alt="User Profile" class="w-8 h-8 rounded-full border border-outline-variant object-cover ml-2 cursor-pointer" data-alt="A close-up portrait of a professional young woman with clear skin and light makeup, looking directly at the camera with a subtle smile. She has dark hair tied back. The lighting is soft and natural, emphasizing a clean, modern aesthetic suitable for a corporate profile avatar. The background is slightly blurred and bright." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBDHSknjpCBkLj8ITYKxvYZ_k1MJDix8DppJwNrHhzxuZT519m72m2TZ7Bo_2FP8pAuPhG-yfRCdWBGuzXdVv76nyT4932667lNLwqu8ecKAzVNTevomAMmAfn4NbZxFiy2fWcE-JS-9nQK6laKfMTafDRyrHJMUiey24KuUJAXUBzx2Oc86V6dN5OWvjKdzWkJurPQ7hlX9SmUmlg039fuQQ628HzvYeGjA7OR65Aef5zo7RYdoqtotQX6JgmK9Q9dSnIrrsXFLjAr"/>
</div>
</header>
<!-- Main Content Canvas -->
<main class="flex-1 ml-0 md:ml-64 pt-20 p-4 md:p-8 md:px-margin-desktop overflow-y-auto">
<!-- Page Header -->
<div class="mb-8 flex justify-between items-end">
<div>
<h2 class="font-headline-xl text-headline-xl text-on-background">Nexus Team Panel</h2>
<p class="font-body-lg text-body-lg text-on-surface-variant mt-2">Manage your team and view current status.</p>
</div>
<button class="hidden md:flex py-2 px-4 bg-surface-container text-on-surface rounded-xl font-label-md text-label-md hover:scale-[1.02] transition-transform duration-200 active:scale-95 items-center gap-2 border border-outline-variant/30">
<span class="material-symbols-outlined text-[18px]">filter_list</span>
                Filter
            </button>
</div>
<!-- Bento Grid Layout -->
<div class="grid grid-cols-1 md:grid-cols-12 gap-gutter">
<!-- Team Health Summary (Span 4 columns on desktop) -->
<div class="col-span-1 md:col-span-4 bg-surface-container-lowest rounded-[24px] p-card-padding shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-container flex flex-col gap-6">
<div class="flex items-center gap-3">
<div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
<span class="material-symbols-outlined">monitor_heart</span>
</div>
<h3 class="font-headline-md text-headline-md text-on-background">Team Health</h3>
</div>
<div class="space-y-5">
<div>
<div class="flex justify-between mb-2">
<span class="font-body-md text-body-md text-on-surface-variant">Overall Workload</span>
<span class="font-label-md text-label-md text-primary">75%</span>
</div>
<div class="w-full bg-primary/10 rounded-full h-2">
<div class="bg-primary h-2 rounded-full" style="width: 75%"></div>
</div>
</div>
<div>
<div class="flex justify-between mb-2">
<span class="font-body-md text-body-md text-on-surface-variant">Sprint Progress</span>
<span class="font-label-md text-label-md text-secondary">92%</span>
</div>
<div class="w-full bg-secondary/10 rounded-full h-2">
<div class="bg-secondary h-2 rounded-full" style="width: 92%"></div>
</div>
</div>
</div>
<div class="mt-auto pt-4 border-t border-outline-variant/20 flex justify-between items-center">
<div class="flex -space-x-3">
<img alt="Avatar" class="w-8 h-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="A young man with short brown hair and a slight smile, wearing a dark blue shirt. He is looking off to the side. The lighting is natural and even, suggesting an outdoor or well-lit indoor environment. The background is a soft, out-of-focus mix of greens and blues, creating a professional yet approachable portrait." src="https://lh3.googleusercontent.com/aida-public/AB6AXuByTDPxHTt4HBRb8EEUDNVkpGmFLPGsbhbbDQlK7U6QIj9aGpDaZGJQSvO6lOstgLVD4spRzESNa4dbZEc_uTWg-4duLfKjXD6bB4P9XJYwCY49GRhFhnfgDZx1c4bxSrzTbohZkmL8QbY6beOpJ5ZqUYGdyZjdn65fI7AtaA0ni5HS_eibc7xelBDsmM1NBpLsfAzHgEcQ14KTE6GoYayA7Eyl7p-ahORaff6y1xUpZVNbDqFZ399cvYPXwAwfAL47pr9Z3fVfQ_iB"/>
<img alt="Avatar" class="w-8 h-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="A portrait of a young woman with long dark hair, smiling warmly. She wears a casual dark top. The lighting is soft and flattering, highlighting her features. The background is a plain, light grey, ensuring the focus remains entirely on her face. A standard, high-quality professional headshot." src="https://lh3.googleusercontent.com/aida-public/AB6AXuAkZdnsnYLo_Ue5dkgnzkQFmHK8cwxGlOcctjJutYR9JYcOHTi29tpBCVeQ32F4-iwkf3b-61DF9K2PKK66Ok2tKmPsHyi-SjBumLxLnnnc3In-mMbNDrwxRjedS01WJ_V36_mshg-IofbQuZnRy54SGPKda9FuaeU-1jNDavp9Uv50UqpyQCocmi9kFZHIWAQ-WGe6NHLbPs2P0V4a8w1HRzPBa53fu8YaNy9TD_rI5YbNg2Sd5VT3zwlbNzbAyQN7W03-4YtODGL1"/>
<img alt="Avatar" class="w-8 h-8 rounded-full border-2 border-surface-container-lowest object-cover" data-alt="A close-up headshot of a middle-aged man with glasses and short, dark hair. He has a serious but professional expression. The background is a very light, almost white gradient. The image is crisp, with high contrast, typical of a corporate directory photo." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBuoazT5ap1C2y0bNzV8zidVWVe2ZJXdKqmFJZe-j66LPTMJ7co6vXq52yB3f5gCN4a1gWfwyTPL7OJ7Ze9hSx5eLtxRPWMysPRKhKwKXW01YFB-Bfu8YkpYIfTvAYXpUMf7YpfkX21sHBZAx5anwf7wD9jVefFC8PsdgYD-kazS7Y1w1bbcS56NXWiJx47RtgC6zTsqKU4fFDOlLgAA6VZdgp6IIvDs2w_945saL4EVrUC2vzMZLq6NnQMsEj1aOOfzWw05fBdv09z"/>
<div class="w-8 h-8 rounded-full border-2 border-surface-container-lowest bg-surface-container-high flex items-center justify-center font-label-md text-label-md text-on-surface-variant text-[10px]">
                            +3
                        </div>
</div>
<button class="font-label-md text-label-md text-primary hover:text-primary-container transition-colors">View Details</button>
</div>
</div>
<!-- Active Members List (Span 8 columns on desktop) -->
<div class="col-span-1 md:col-span-8 bg-surface-container-lowest rounded-[24px] p-card-padding shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-container flex flex-col">
<div class="flex justify-between items-center mb-6">
<h3 class="font-headline-md text-headline-md text-on-background">Active Members</h3>
<div class="flex gap-2">
<span class="inline-flex items-center px-3 py-1 rounded-full bg-secondary-container/30 text-on-secondary-container font-label-md text-label-md gap-1">
<span class="w-2 h-2 rounded-full bg-secondary"></span> Active (3)
                        </span>
<span class="inline-flex items-center px-3 py-1 rounded-full bg-[#fff4e5] text-[#d97706] font-label-md text-label-md gap-1">
<span class="w-2 h-2 rounded-full bg-[#e67e22]"></span> Away (2)
                        </span>
</div>
</div>
<div class="flex-1 overflow-y-auto pr-2 space-y-3">
<!-- Member Card: Active -->
<div class="flex items-center justify-between p-4 rounded-xl hover:bg-surface-container-low transition-colors group">
<div class="flex items-center gap-4">
<div class="relative">
<img alt="Sarah Jenkins" class="w-12 h-12 rounded-full object-cover shadow-sm" data-alt="A close-up portrait of a professional young woman with clear skin and light makeup, looking directly at the camera with a subtle smile. She has dark hair tied back. The lighting is soft and natural, emphasizing a clean, modern aesthetic suitable for a corporate profile avatar. The background is slightly blurred and bright." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDUUdQHEVleB5EUwlrqP9GaWGxTI_HrHwIpsJfDy8nXXNNkYSUX0RXm7aUIQ9zN_KBZK9Lb8xl7o417btyy59dHCI2KWwrtccMzlvUNZeHGjrmZ-zZ7mD3mfiQW0RBS67m9fpAYfNlwRPFCP3STaNaE24-OAwX19PqrB6r3tKhP9yH8ObDhmqKID2KBdKRTh-tXuF0m13MxSSkVAaQZI8-uP2Acm6tqMXBxYUP2ZqjDKP1y9gab2-eCa8yFsxuutqmLcbY8ZUjY6Gf_"/>
<div class="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-secondary border-2 border-surface-container-lowest"></div>
</div>
<div>
<h4 class="font-headline-md text-[16px] text-on-background">Sarah Jenkins</h4>
<p class="font-body-md text-[13px] text-on-surface-variant">Frontend Developer • Working on UI components</p>
</div>
</div>
<div class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
<button class="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors">
<span class="material-symbols-outlined text-[20px]">chat</span>
</button>
<button class="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors">
<span class="material-symbols-outlined text-[20px]">more_vert</span>
</button>
</div>
</div>
<!-- Member Card: Busy -->
<div class="flex items-center justify-between p-4 rounded-xl hover:bg-surface-container-low transition-colors group">
<div class="flex items-center gap-4">
<div class="relative">
<img alt="Michael Chen" class="w-12 h-12 rounded-full object-cover shadow-sm" data-alt="A young man with short brown hair and a slight smile, wearing a dark blue shirt. He is looking off to the side. The lighting is natural and even, suggesting an outdoor or well-lit indoor environment. The background is a soft, out-of-focus mix of greens and blues, creating a professional yet approachable portrait." src="https://lh3.googleusercontent.com/aida-public/AB6AXuCdmzLh6_M0VdzTb3BiPO3ml3Z2-ABwMPEitGhusHkVh5YHiApunPQtR7rfTDsiydE83hNLi3WpaoKPIuDhNQT9F_n7_joWINzY3z0cy701ZS-v91ZqWc4FHLrfB5z6Af8QMzAPD0GYt7aAh1GBb8UH8XfMm7-mVtPGqrjy2FJa60sy_bCWs-cT_e3g6wZXZdWKEKSUhPzNlr1mVfnlSrtJOm0RKOS2cPwadGyxuIjxYiQ7D9M1q95VApoKDqTenZajLKwCyAmFBoe7"/>
<div class="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-error border-2 border-surface-container-lowest"></div>
</div>
<div>
<h4 class="font-headline-md text-[16px] text-on-background">Michael Chen</h4>
<p class="font-body-md text-[13px] text-on-surface-variant flex items-center gap-1">
<span class="material-symbols-outlined text-[14px]">videocam</span> In a meeting
                                </p>
</div>
</div>
<div class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
<button class="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors">
<span class="material-symbols-outlined text-[20px]">chat</span>
</button>
<button class="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors">
<span class="material-symbols-outlined text-[20px]">more_vert</span>
</button>
</div>
</div>
<!-- Member Card: Away -->
<div class="flex items-center justify-between p-4 rounded-xl hover:bg-surface-container-low transition-colors group">
<div class="flex items-center gap-4">
<div class="relative opacity-60">
<img alt="David Foster" class="w-12 h-12 rounded-full object-cover shadow-sm" data-alt="A close-up headshot of a middle-aged man with glasses and short, dark hair. He has a serious but professional expression. The background is a very light, almost white gradient. The image is crisp, with high contrast, typical of a corporate directory photo." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDKAYx96UdizGJJxaIdvHPpOu9gZAQJplTXMBZlVQLIWCxuPpsRdTCIuPrdzazPW_WQZ10CLj9eHgME7urKxHwGNwEjuDZPBJkgY57Um4Qmc9owxqhx1Dd7sQ_BnAf3PhpT58NpGP47ShfDF8EqKAAp3sEKNvVoaAIs15rmykkMug9dPq4FpujjAH3yh36c90WQTMc5oI6GVFhtT6505IrJiWnhxM9HO2pKdXIFGeStHhMZZolseB8Q5OVN9gJdFB7jVa09hMIkRcl9"/>
<div class="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#e67e22] border-2 border-surface-container-lowest"></div>
</div>
<div>
<h4 class="font-headline-md text-[16px] text-on-background">David Foster</h4>
<p class="font-body-md text-[13px] text-on-surface-variant">Backend Engineer • Away since 2h</p>
</div>
</div>
<div class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
<button class="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors">
<span class="material-symbols-outlined text-[20px]">chat</span>
</button>
<button class="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors">
<span class="material-symbols-outlined text-[20px]">more_vert</span>
</button>
</div>
</div>
</div>
</div>
<!-- Recent Activity (Full Width Bottom) -->
<div class="col-span-1 md:col-span-12 bg-surface-container-lowest rounded-[24px] p-card-padding shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-container">
<h3 class="font-headline-md text-headline-md text-on-background mb-4">Recent Contributions</h3>
<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
<!-- Activity Card 1 -->
<div class="p-4 border border-outline-variant/30 rounded-xl bg-surface-bright flex gap-4 hover:shadow-sm transition-shadow">
<div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-1">
<span class="material-symbols-outlined text-[18px]">commit</span>
</div>
<div>
<p class="font-body-md text-body-md text-on-background"><span class="font-bold">Sarah Jenkins</span> pushed 3 commits to <span class="text-primary cursor-pointer hover:underline">main</span></p>
<p class="font-label-md text-[11px] text-on-surface-variant mt-1">10 minutes ago</p>
</div>
</div>
<!-- Activity Card 2 -->
<div class="p-4 border border-outline-variant/30 rounded-xl bg-surface-bright flex gap-4 hover:shadow-sm transition-shadow">
<div class="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center text-secondary shrink-0 mt-1">
<span class="material-symbols-outlined text-[18px]">task_alt</span>
</div>
<div>
<p class="font-body-md text-body-md text-on-background"><span class="font-bold">David Foster</span> completed task <span class="text-secondary cursor-pointer hover:underline">#API-402</span></p>
<p class="font-label-md text-[11px] text-on-surface-variant mt-1">1 hour ago</p>
</div>
</div>
<!-- Activity Card 3 -->
<div class="p-4 border border-outline-variant/30 rounded-xl bg-surface-bright flex gap-4 hover:shadow-sm transition-shadow">
<div class="w-8 h-8 rounded-full bg-[#fff4e5] flex items-center justify-center text-[#d97706] shrink-0 mt-1">
<span class="material-symbols-outlined text-[18px]">comment</span>
</div>
<div>
<p class="font-body-md text-body-md text-on-background"><span class="font-bold">Michael Chen</span> commented on PR <span class="text-[#d97706] cursor-pointer hover:underline">#124</span></p>
<p class="font-label-md text-[11px] text-on-surface-variant mt-1">3 hours ago</p>
</div>
</div>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;