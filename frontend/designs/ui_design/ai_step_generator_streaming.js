const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - AI Step Generator</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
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
        .blinking-cursor {
            font-weight: 100;
            font-size: 20px;
            color: #4648d4;
            animation: 1s blink step-end infinite;
        }
        @keyframes blink {
            from, to { color: transparent; }
            50% { color: #4648d4; }
        }
        
        .ai-glow-bg {
            background: radial-gradient(circle at 50% -20%, rgba(70, 72, 212, 0.08) 0%, rgba(247, 249, 251, 0) 70%);
        }
    </style>
</head>
<body class="bg-background text-on-background min-h-screen flex flex-col md:flex-row">
<!-- SideNavBar (Desktop) -->
<nav class="hidden md:flex h-screen w-64 fixed left-0 top-0 flex-col bg-surface/90 dark:bg-inverse-surface/90 backdrop-blur-xl border-r border-outline-variant/30 dark:border-outline/20 shadow-md py-6 px-4 space-y-2 z-40">
<div class="mb-8 px-4 flex flex-col">
<span class="font-headline-md text-headline-md text-primary dark:text-primary-fixed-dim font-extrabold tracking-tight">Nexus</span>
<span class="font-label-md text-label-md text-on-surface-variant uppercase mt-1">Project Coordinator</span>
</div>
<a class="flex items-center gap-3 px-4 py-3 bg-primary/10 text-primary dark:bg-primary-container/20 dark:text-primary-fixed border-l-4 border-primary rounded-r-xl font-semibold scale-[0.98] transition-all" href="#">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
<span class="font-body-md text-body-md">Dashboard</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-surface-variant hover:bg-surface-container-high dark:hover:bg-surface-variant/10 rounded-xl transition-all hover:scale-[1.02] duration-200" href="#">
<span class="material-symbols-outlined" data-icon="view_kanban">view_kanban</span>
<span class="font-body-md text-body-md">Kanban</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-surface-variant hover:bg-surface-container-high dark:hover:bg-surface-variant/10 rounded-xl transition-all hover:scale-[1.02] duration-200" href="#">
<span class="material-symbols-outlined" data-icon="timeline">timeline</span>
<span class="font-body-md text-body-md">Timeline</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-surface-variant hover:bg-surface-container-high dark:hover:bg-surface-variant/10 rounded-xl transition-all hover:scale-[1.02] duration-200" href="#">
<span class="material-symbols-outlined" data-icon="priority_high">priority_high</span>
<span class="font-body-md text-body-md">Conflict Feed</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-surface-variant hover:bg-surface-container-high dark:hover:bg-surface-variant/10 rounded-xl transition-all hover:scale-[1.02] duration-200" href="#">
<span class="material-symbols-outlined" data-icon="group">group</span>
<span class="font-body-md text-body-md">Team</span>
</a>
<div class="mt-auto space-y-2 pt-6">
<button class="w-full py-3 px-4 bg-gradient-to-r from-primary to-surface-tint text-on-primary rounded-xl font-label-md text-label-md hover:scale-[1.02] transition-transform duration-200 shadow-sm flex items-center justify-center gap-2">
<span class="material-symbols-outlined" data-icon="add">add</span>
                New Project
            </button>
<div class="pt-4 border-t border-outline-variant/30 space-y-1">
<a class="flex items-center gap-3 px-4 py-2 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
<span class="font-body-md text-body-md">Settings</span>
</a>
<a class="flex items-center gap-3 px-4 py-2 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="help_outline">help_outline</span>
<span class="font-body-md text-body-md">Help</span>
</a>
</div>
</div>
</nav>
<!-- TopNavBar (Mobile Only) -->
<header class="md:hidden flex justify-between items-center w-full px-margin-mobile h-16 sticky top-0 z-50 bg-surface/80 backdrop-blur-xl shadow-sm">
<span class="font-headline-lg-mobile text-headline-lg-mobile tracking-tight text-primary font-extrabold">Nexus</span>
<div class="flex items-center gap-4 text-primary">
<button class="hover:bg-surface-container-high p-2 rounded-full transition-colors"><span class="material-symbols-outlined" data-icon="notifications">notifications</span></button>
<button class="hover:bg-surface-container-high p-2 rounded-full transition-colors"><span class="material-symbols-outlined" data-icon="account_circle">account_circle</span></button>
</div>
</header>
<!-- Main Content Canvas -->
<main class="flex-1 md:ml-64 p-margin-mobile md:p-margin-desktop ai-glow-bg relative overflow-hidden">
<!-- Bento Container for AI Panel -->
<div class="max-w-4xl mx-auto">
<div class="bg-surface-container-lowest border border-surface-variant rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-card-padding relative overflow-hidden z-10">
<!-- Inner Glow decorative element -->
<div class="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[40px] -z-10 pointer-events-none"></div>
<!-- Header Area -->
<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
<div>
<div class="flex items-center gap-2 text-primary mb-1">
<span class="material-symbols-outlined text-xl" data-icon="auto_awesome" data-weight="fill" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
<h2 class="font-headline-md text-headline-md text-on-surface">Your AI steps for today</h2>
</div>
<p class="font-body-md text-body-md text-on-surface-variant">Generated from current sprint conflicts &amp; priority queue.</p>
</div>
<button class="flex items-center gap-2 px-4 py-2 bg-surface-container-low hover:bg-surface-container-high text-primary rounded-xl transition-all hover:scale-[1.02] border border-outline-variant/30 font-label-md text-label-md">
<span class="material-symbols-outlined text-sm" data-icon="refresh">refresh</span>
                        Refresh Steps
                    </button>
</div>
<!-- Streaming Content Area -->
<div class="space-y-6">
<!-- Step 1 (Completed Stream) -->
<div class="flex gap-4 items-start">
<div class="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-headline-md text-headline-md text-sm mt-1">1</div>
<div class="flex-1 bg-surface rounded-xl p-4 border border-surface-container-highest">
<h3 class="font-headline-md text-headline-md text-on-surface text-base mb-2">Resolve API Rate Limit Exception</h3>
<p class="font-body-md text-body-md text-on-surface-variant">Investigate the recent spike in 429 Too Many Requests errors originating from the payment gateway integration. Review the retry logic in \`PaymentService.ts\` and implement exponential backoff if not already present.</p>
<div class="mt-3 flex gap-2">
<span class="px-2 py-1 bg-error-container text-on-error-container rounded-full font-label-md text-label-md text-[10px]">High Priority</span>
<span class="px-2 py-1 bg-surface-container-highest text-on-surface-variant rounded-full font-label-md text-label-md text-[10px]">Backend</span>
</div>
</div>
</div>
<!-- Step 2 (Completed Stream) -->
<div class="flex gap-4 items-start">
<div class="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-headline-md text-headline-md text-sm mt-1">2</div>
<div class="flex-1 bg-surface rounded-xl p-4 border border-surface-container-highest">
<h3 class="font-headline-md text-headline-md text-on-surface text-base mb-2">Review UI Component Standardization</h3>
<p class="font-body-md text-body-md text-on-surface-variant">The new Bento grid components need visual QA against the figma designs. Specifically, check the internal padding (\`p-card-padding\`) consistency and ensure the shadow spreads match the Level 1 elevation specs.</p>
<div class="mt-3 flex gap-2">
<span class="px-2 py-1 bg-secondary-container text-on-secondary-container rounded-full font-label-md text-label-md text-[10px]">Medium Priority</span>
<span class="px-2 py-1 bg-surface-container-highest text-on-surface-variant rounded-full font-label-md text-label-md text-[10px]">Frontend</span>
</div>
</div>
</div>
<!-- Step 3 (Currently Streaming) -->
<div class="flex gap-4 items-start">
<div class="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline-md text-headline-md text-sm mt-1 shadow-sm">3</div>
<div class="flex-1 bg-surface rounded-xl p-4 border border-primary/30 shadow-[0_0_15px_rgba(70,72,212,0.05)] relative overflow-hidden">
<!-- Animated scanning line effect -->
<div class="absolute left-0 top-0 w-1 h-full bg-primary"></div>
<h3 class="font-headline-md text-headline-md text-on-surface text-base mb-2 flex items-center gap-2">
                                Draft Team Update
                                <span class="flex h-2 w-2 relative">
<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
<span class="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
</span>
</h3>
<p class="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                                Summarize the sprint blockers resolved today and outline the pending architecture decisions for the upcoming microservices split. Be sure to mention the database migration schedule currently set for late Friday night<span class="blinking-cursor">|</span>
</p>
</div>
</div>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;