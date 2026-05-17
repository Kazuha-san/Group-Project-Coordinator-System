const html = `<!DOCTYPE html>

<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Progress Monitor</title>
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
                        "surface-container-highest": "#e0e3e5",
                        "on-tertiary-fixed-variant": "#653e00",
                        "surface-container-lowest": "#ffffff",
                        "primary-container": "#6063ee",
                        "on-primary": "#ffffff",
                        "secondary-fixed": "#6ffbbe",
                        "on-secondary": "#ffffff",
                        "surface-variant": "#e0e3e5",
                        "surface-container-low": "#f2f4f6",
                        "surface-bright": "#f7f9fb",
                        "error": "#ba1a1a",
                        "on-surface-variant": "#464554",
                        "surface": "#f7f9fb",
                        "surface-tint": "#494bd6",
                        "inverse-primary": "#c0c1ff",
                        "secondary": "#006c49",
                        "error-container": "#ffdad6",
                        "surface-dim": "#d8dadc",
                        "on-secondary-fixed-variant": "#005236",
                        "tertiary-container": "#a36700",
                        "tertiary-fixed": "#ffddb8",
                        "on-error": "#ffffff",
                        "primary": "#4648d4",
                        "outline-variant": "#c7c4d7",
                        "on-tertiary-fixed": "#2a1700",
                        "on-tertiary-container": "#fffbff",
                        "inverse-on-surface": "#eff1f3",
                        "secondary-container": "#6cf8bb",
                        "on-tertiary": "#ffffff",
                        "on-surface": "#191c1e",
                        "on-secondary-container": "#00714d",
                        "surface-container-high": "#e6e8ea",
                        "tertiary-fixed-dim": "#ffb95f",
                        "primary-fixed-dim": "#c0c1ff",
                        "on-primary-container": "#fffbff",
                        "on-primary-fixed-variant": "#2f2ebe",
                        "background": "#f7f9fb",
                        "tertiary": "#825100",
                        "on-background": "#191c1e",
                        "outline": "#767586",
                        "on-primary-fixed": "#07006c",
                        "on-secondary-fixed": "#002113",
                        "surface-container": "#eceef0",
                        "secondary-fixed-dim": "#4edea3",
                        "on-error-container": "#93000a",
                        "inverse-surface": "#2d3133",
                        "primary-fixed": "#e1e0ff"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "card-padding": "24px",
                        "gutter": "24px",
                        "base-unit": "4px",
                        "margin-mobile": "16px",
                        "margin-desktop": "32px"
                    },
                    "fontFamily": {
                        "headline-md": ["Sora"],
                        "body-md": ["Sora"],
                        "headline-xl": ["Sora"],
                        "headline-lg-mobile": ["Sora"],
                        "headline-lg": ["Sora"],
                        "body-lg": ["Sora"],
                        "label-md": ["Sora"]
                    },
                    "fontSize": {
                        "headline-md": ["20px", { "lineHeight": "1.4", "fontWeight": "600" }],
                        "body-md": ["14px", { "lineHeight": "1.5", "fontWeight": "400" }],
                        "headline-xl": ["32px", { "lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "600" }],
                        "headline-lg-mobile": ["20px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "headline-lg": ["24px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "body-lg": ["16px", { "lineHeight": "1.6", "fontWeight": "400" }],
                        "label-md": ["12px", { "lineHeight": "1", "letterSpacing": "0.05em", "fontWeight": "600" }]
                    }
                }
            }
        }
    </script>
<style>
        body {
            background-color: #f7f9fb;
        }
        .bento-shadow {
            box-shadow: 0px 4px 20px rgba(0,0,0,0.03);
        }
        .glass-panel {
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
        }
    </style>
</head>
<body class="font-body-md text-body-md text-on-background min-h-screen flex flex-col md:flex-row">
<header class="flex justify-between items-center w-full px-margin-mobile h-16 bg-surface/80 backdrop-blur-xl shadow-sm docked full-width top-0 sticky z-50 md:hidden glass-panel">
<div class="font-headline-lg-mobile text-headline-lg-mobile tracking-tight text-primary">Nexus</div>
<div class="flex gap-4">
<span class="material-symbols-outlined text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer p-1 rounded-full">notifications</span>
<span class="material-symbols-outlined text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer p-1 rounded-full">account_circle</span>
</div>
</header>
<aside class="h-screen w-64 fixed left-0 top-0 flex flex-col bg-surface/90 backdrop-blur-xl border-r border-outline-variant/30 shadow-md hidden md:flex z-50 glass-panel">
<div class="py-6 px-4">
<div class="font-headline-md text-headline-md text-primary flex items-center gap-3">
<span class="material-symbols-outlined text-[32px]">group_work</span>
                Nexus
            </div>
<div class="text-on-surface-variant font-body-md text-body-md mt-1">Project Coordinator</div>
</div>
<nav class="flex flex-col h-full py-6 px-4 space-y-2">
<a class="flex items-center gap-3 px-4 py-3 bg-primary/10 text-primary border-l-4 border-primary rounded-r-xl font-headline-md text-[16px] font-semibold scale-[0.98] transition-all" href="#">
<span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">dashboard</span>
                Dashboard
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl hover:scale-[1.02] transition-transform duration-200" href="#">
<span class="material-symbols-outlined">view_kanban</span> Kanban
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl hover:scale-[1.02] transition-transform duration-200" href="#">
<span class="material-symbols-outlined">timeline</span> Timeline
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl hover:scale-[1.02] transition-transform duration-200" href="#">
<span class="material-symbols-outlined">priority_high</span> Conflict Feed
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl hover:scale-[1.02] transition-transform duration-200" href="#">
<span class="material-symbols-outlined">group</span> Team
            </a>
</nav>
<div class="mt-auto px-4 py-6 border-t border-outline-variant/30 space-y-2">
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl hover:scale-[1.02] transition-transform duration-200" href="#">
<span class="material-symbols-outlined">settings</span> Settings
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl hover:scale-[1.02] transition-transform duration-200" href="#">
<span class="material-symbols-outlined">help_outline</span> Help
            </a>
</div>
</aside>
<main class="flex-1 md:ml-64 p-margin-mobile md:p-margin-desktop w-full max-w-[1440px] mx-auto overflow-x-hidden">
<div class="flex justify-between items-end mb-8 border-b border-surface-variant pb-4">
<div>
<h1 class="font-headline-xl text-headline-xl text-on-background">Progress Monitor</h1>
<p class="font-body-lg text-body-lg text-on-surface-variant mt-2">Deep-dive analytics and global project velocity.</p>
</div>
<div class="flex items-center gap-2 bg-surface-container-lowest border border-surface-variant px-3 py-1.5 rounded-full shadow-sm">
<span class="relative flex h-2.5 w-2.5">
<span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-secondary"></span>
</span>
<span class="font-label-md text-label-md text-on-surface-variant tracking-wider uppercase">Live Sync</span>
</div>
</div>
<div class="grid grid-cols-1 md:grid-cols-12 gap-gutter">
<div class="md:col-span-4 bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant bento-shadow flex flex-col items-center justify-center relative overflow-hidden">
<div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-secondary-container"></div>
<h2 class="font-headline-md text-headline-md text-on-background w-full text-left mb-6">Global Progress</h2>
<div class="relative w-[180px] h-[180px] flex items-center justify-center">
<svg class="transform -rotate-90 w-full h-full" viewbox="0 0 140 140">
<circle cx="70" cy="70" fill="transparent" r="60" stroke="#f2f4f6" stroke-width="12"></circle>
<circle cx="70" cy="70" fill="transparent" r="60" stroke="#4648d4" stroke-dasharray="376.99" stroke-dashoffset="105.55" stroke-linecap="round" stroke-width="12"></circle>
<line stroke="#191c1e" stroke-width="3" transform="rotate(270, 70, 70)" x1="70" x2="70" y1="10" y2="2"></line>
</svg>
<div class="absolute flex flex-col items-center justify-center text-center">
<span class="font-headline-xl text-[48px] text-primary tracking-tighter">72%</span>
</div>
</div>
<div class="mt-6 text-center">
<p class="font-body-lg text-body-lg text-on-surface">318 of 440 tasks done</p>
<p class="font-label-md text-label-md text-on-surface-variant mt-1 flex items-center justify-center gap-1">
<span class="material-symbols-outlined text-[14px]">trending_up</span> On track for Q3 Release
                    </p>
</div>
</div>
<div class="md:col-span-8 bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant bento-shadow">
<div class="flex justify-between items-center mb-6">
<h2 class="font-headline-md text-headline-md text-on-background">GitHub Velocity</h2>
<button class="font-label-md text-label-md text-primary flex items-center gap-1 hover:bg-primary/5 px-2 py-1 rounded-md transition-colors">
                        View Repository <span class="material-symbols-outlined text-[16px]">open_in_new</span>
</button>
</div>
<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
<div class="bg-surface-container-low p-4 rounded-lg border border-surface-variant flex flex-col hover:scale-[1.02] transition-transform">
<div class="flex items-center gap-2 mb-2">
<div class="bg-primary/10 p-1.5 rounded-md text-primary">
<span class="material-symbols-outlined text-[18px]">commit</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant uppercase">Commits</span>
</div>
<span class="font-headline-lg text-headline-lg text-on-background mt-auto">1,402</span>
<span class="font-label-md text-label-md text-secondary mt-1">+12% this week</span>
</div>
<div class="bg-surface-container-low p-4 rounded-lg border border-surface-variant flex flex-col hover:scale-[1.02] transition-transform">
<div class="flex items-center gap-2 mb-2">
<div class="bg-tertiary-container/10 p-1.5 rounded-md text-tertiary-container">
<span class="material-symbols-outlined text-[18px]">merge_type</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant uppercase">Open PRs</span>
</div>
<span class="font-headline-lg text-headline-lg text-on-background mt-auto">34</span>
<span class="font-label-md text-label-md text-on-surface-variant mt-1">8 requires review</span>
</div>
<div class="bg-surface-container-low p-4 rounded-lg border border-surface-variant flex flex-col hover:scale-[1.02] transition-transform">
<div class="flex items-center gap-2 mb-2">
<div class="bg-error/10 p-1.5 rounded-md text-error">
<span class="material-symbols-outlined text-[18px]">bug_report</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant uppercase">Issues</span>
</div>
<span class="font-headline-lg text-headline-lg text-on-background mt-auto">12</span>
<span class="font-label-md text-label-md text-error mt-1">3 Critical</span>
</div>
<div class="bg-surface-container-low p-4 rounded-lg border border-surface-variant flex flex-col hover:scale-[1.02] transition-transform">
<div class="flex items-center gap-2 mb-2">
<div class="bg-secondary/10 p-1.5 rounded-md text-secondary">
<span class="material-symbols-outlined text-[18px]">groups</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant uppercase">Contributors</span>
</div>
<span class="font-headline-lg text-headline-lg text-on-background mt-auto">18</span>
<span class="font-label-md text-label-md text-on-surface-variant mt-1">Across 3 teams</span>
</div>
</div>
</div>
<div class="md:col-span-12 bg-surface-container-lowest rounded-xl border border-surface-variant bento-shadow overflow-hidden mt-2">
<div class="p-card-padding border-b border-surface-variant flex justify-between items-center bg-surface-bright">
<h2 class="font-headline-md text-headline-md text-on-background">Contributor Breakdown</h2>
<div class="flex gap-2">
<button class="border border-outline-variant text-on-surface-variant px-3 py-1.5 rounded-md font-label-md text-label-md hover:bg-surface-container-high transition-colors flex items-center gap-1">
<span class="material-symbols-outlined text-[16px]">filter_list</span> Filter
                        </button>
</div>
</div>
<div class="overflow-x-auto w-full">
<table class="w-full text-left border-collapse">
<thead>
<tr class="bg-surface-container-low">
<th class="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold border-b border-surface-variant">Contributor</th>
<th class="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold border-b border-surface-variant">Tasks Done</th>
<th class="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold border-b border-surface-variant">Commits</th>
<th class="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold border-b border-surface-variant">PRs Merged</th>
<th class="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold border-b border-surface-variant">Lines Added</th>
<th class="py-4 px-6 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold border-b border-surface-variant">Docs Score</th>
</tr>
</thead>
<tbody class="font-body-md text-body-md text-on-background divide-y divide-surface-variant">
<tr class="hover:bg-surface-bright transition-colors group">
<td class="py-4 px-6 flex items-center gap-3">
<img alt="Profile" class="w-10 h-10 rounded-full border-2 border-surface-container-lowest shadow-sm" data-alt="A professional headshot of a young female software engineer in a modern, brightly lit corporate office setting. The aesthetic is clean and high-end, matching a light-mode UI design. Soft ambient lighting highlights her face against a softly blurred, minimalist glass wall background." src="https://lh3.googleusercontent.com/aida-public/AB6AXuCmFjxZqGxXynFmDwnahz6TDpLAsY71T9yUh40pRCAzEOUUM9h-hAQr5I5sWwf5ogJOaoOMPbKx5dSN2Z2onRPhdHqyjvq1rYchei1l5J2ZEoAmPwpBbCWMD7G2_bWrDO4hEdtBB-0ZXLmjsbwazrIHhbgA3JFr_uTeCn-ZfAiFrnhp8fs7SBU8bv8Jt-aqjD3JGd1bj0p5zXzyeL3uV8nH4fzDhBECpku_UNhlRAFXtxX6X54lLunyHIUcGDu1igda63TZvO4k62B4"/>
<div>
<div class="font-semibold text-on-surface">Elena Rodriguez</div>
<div class="text-on-surface-variant text-xs">Frontend Lead</div>
</div>
</td>
<td class="py-4 px-6">
<div class="flex items-center gap-2">
<span class="font-semibold">42</span>
<div class="w-16 h-1.5 bg-surface-variant rounded-full overflow-hidden">
<div class="bg-primary h-full w-[80%] rounded-full"></div>
</div>
</div>
</td>
<td class="py-4 px-6">284</td>
<td class="py-4 px-6">18</td>
<td class="py-4 px-6 text-secondary font-mono text-sm">+12,400</td>
<td class="py-4 px-6">
<span class="bg-secondary/10 text-on-secondary-container px-2.5 py-1 rounded-full font-label-md text-label-md">98 / 100</span>
</td>
</tr>
<tr class="hover:bg-surface-bright transition-colors group">
<td class="py-4 px-6 flex items-center gap-3">
<img alt="Profile" class="w-10 h-10 rounded-full border-2 border-surface-container-lowest shadow-sm" data-alt="A clean, professional portrait of a male backend developer in his 30s. He is wearing a dark grey sweater in a minimalist workspace. The lighting is crisp and cool, perfectly suited for a premium tech product's light theme interface. The background is slightly out of focus, showing structural geometric interior elements." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBvUbEboygPtLoj1WCOUUWRuTPwPaa6B2l0GJietK9lk9Kg-VX38xjRDOuFzvwteiXII_h9LkY05xqFc4FLN7_ipNuNDQlD4oHvYFV_bveDTacsFQzhR9GXMDJyreEy7ataclB0HXYdfNvI12w0FNiCyy8UC6u4NexJKana1Xfc-DA1oKOWEaAjNuDPVrrJEEqpPwucVD0jD1DMFNiOz9mDOB-3BO4eL1VguVKSLGcRs7AGftutFUDdNyAYfL78dTdSsKj4LsNmEc0O"/>
<div>
<div class="font-semibold text-on-surface">Marcus Chen</div>
<div class="text-on-surface-variant text-xs">Systems Architect</div>
</div>
</td>
<td class="py-4 px-6">
<div class="flex items-center gap-2">
<span class="font-semibold">38</span>
<div class="w-16 h-1.5 bg-surface-variant rounded-full overflow-hidden">
<div class="bg-primary h-full w-[70%] rounded-full"></div>
</div>
</div>
</td>
<td class="py-4 px-6">312</td>
<td class="py-4 px-6">24</td>
<td class="py-4 px-6 text-secondary font-mono text-sm">+8,920</td>
<td class="py-4 px-6">
<span class="bg-tertiary-container/10 text-on-tertiary-fixed-variant px-2.5 py-1 rounded-full font-label-md text-label-md">85 / 100</span>
</td>
</tr>
<tr class="hover:bg-surface-bright transition-colors group">
<td class="py-4 px-6 flex items-center gap-3">
<img alt="Profile" class="w-10 h-10 rounded-full border-2 border-surface-container-lowest shadow-sm" data-alt="An energetic headshot of a non-binary tech professional smiling subtly. The lighting is bright, airy, and high-key, creating a highly polished corporate look. The setting is a bright, modern open-plan office space reflecting an Apple-like smooth aesthetic with white and light grey tones." src="https://lh3.googleusercontent.com/aida-public/AB6AXuD-E59z5_RYRETa8LlPu-ovgGfKwXxsHqdGBeB3xn5JbK7XxRkwjTw2eLfNi1DpwTtdh8XcEW12-21bdXBGc8KTiIzEn5KK7W3ndgx3kh5sT1mBbQzay9nhodUbColb04uxtbJPxUU3nzzz1JSiSqnlWfY1Epqxn4QR-cxoFw49FUmllC-tvSXDapmaEqmaBvSek1_wzAJdgZecwWxcZQ-YUI1S8jOIfJwiWbyaA7xB7w8A7lEzeXWRAERwPjc-xB9MZwCW_RSOvjff"/>
<div>
<div class="font-semibold text-on-surface">Alex Mercer</div>
<div class="text-on-surface-variant text-xs">Data Engineer</div>
</div>
</td>
<td class="py-4 px-6">
<div class="flex items-center gap-2">
<span class="font-semibold">56</span>
<div class="w-16 h-1.5 bg-surface-variant rounded-full overflow-hidden">
<div class="bg-primary h-full w-[95%] rounded-full"></div>
</div>
</div>
</td>
<td class="py-4 px-6">145</td>
<td class="py-4 px-6">12</td>
<td class="py-4 px-6 text-secondary font-mono text-sm">+4,100</td>
<td class="py-4 px-6">
<span class="bg-secondary/10 text-on-secondary-container px-2.5 py-1 rounded-full font-label-md text-label-md">92 / 100</span>
</td>
</tr>
<tr class="hover:bg-surface-bright transition-colors group">
<td class="py-4 px-6 flex items-center gap-3">
<div class="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center font-headline-md text-on-surface-variant border-2 border-surface-container-lowest shadow-sm">
                                        SK
                                    </div>
<div>
<div class="font-semibold text-on-surface">Sarah K.</div>
<div class="text-on-surface-variant text-xs">UX Researcher</div>
</div>
</td>
<td class="py-4 px-6">
<div class="flex items-center gap-2">
<span class="font-semibold">14</span>
<div class="w-16 h-1.5 bg-surface-variant rounded-full overflow-hidden">
<div class="bg-surface-tint h-full w-[30%] rounded-full"></div>
</div>
</div>
</td>
<td class="py-4 px-6">12</td>
<td class="py-4 px-6">2</td>
<td class="py-4 px-6 text-secondary font-mono text-sm">+450</td>
<td class="py-4 px-6">
<span class="bg-surface-container-high text-on-surface-variant px-2.5 py-1 rounded-full font-label-md text-label-md">N/A</span>
</td>
</tr>
</tbody>
</table>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;