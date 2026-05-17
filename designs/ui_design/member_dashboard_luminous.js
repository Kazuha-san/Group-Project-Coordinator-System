const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Member Dashboard - Nexus</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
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
                        "headline-md": ["Sora"],
                        "headline-lg-mobile": ["Sora"],
                        "body-md": ["Sora"],
                        "body-lg": ["Sora"],
                        "headline-xl": ["Sora"],
                        "headline-lg": ["Sora"],
                        "label-md": ["Sora"]
                    },
                    "fontSize": {
                        "headline-md": ["20px", { "lineHeight": "1.4", "fontWeight": "600" }],
                        "headline-lg-mobile": ["20px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "body-md": ["14px", { "lineHeight": "1.5", "fontWeight": "400" }],
                        "body-lg": ["16px", { "lineHeight": "1.6", "fontWeight": "400" }],
                        "headline-xl": ["32px", { "lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "600" }],
                        "headline-lg": ["24px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "label-md": ["12px", { "lineHeight": "1", "letterSpacing": "0.05em", "fontWeight": "600" }]
                    }
                }
            }
        }
    </script>
<style>
        .glass-panel {
            background: rgba(248, 250, 252, 0.8);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(241, 245, 249, 0.5);
            box-shadow: 0px 4px 20px rgba(0,0,0,0.03);
        }
    </style>
</head>
<body class="bg-background text-on-background font-body-md min-h-screen flex">
<!-- TopNavBar (Mobile Only) -->
<header class="md:hidden sticky top-0 z-50 flex items-center justify-between px-margin-mobile w-full h-16 bg-surface/80 dark:bg-surface/80 backdrop-blur-xl shadow-sm bg-surface-container-low dark:bg-surface-container-lowest">
<div class="font-headline-lg-mobile text-headline-lg-mobile font-bold text-primary dark:text-primary-fixed-dim">Nexus</div>
<div class="flex items-center gap-4">
<button class="text-on-surface-variant hover:scale-[1.02] transition-transform duration-200 active:scale-95">
<span class="material-symbols-outlined" data-icon="notifications">notifications</span>
</button>
<img alt="User profile avatar" class="w-8 h-8 rounded-full border border-outline-variant/30" src="https://lh3.googleusercontent.com/aida-public/AB6AXuATPu_FvQv95wj26ZB8VyjldNXAzNTjeLBnNtqLP7-PrTVpY1TDVjbVLQjzQFEkA51a80WvcL_mspfcLPebCZYqE0Rd8ERGvnfh0A-OkzyqDFm2QO_LQufVInDAhZu5uK2SCV2oGlNqBWoZGjsvL6YNqLxjUtlZtbYBtxqJyQGs9ygJvtxH2mSJQMCHDf1NcK4vRZoYQiZPMihsc_VJALdak1Ox1Z8m9tVR3sgyhaEjjYFoxV27bDXwxIXhLNIMyotRCcW21hkb8n83"/>
</div>
</header>
<!-- SideNavBar (Web) -->
<nav class="hidden md:flex fixed left-0 top-0 bottom-0 w-[240px] flex-col py-6 border-r border-outline-variant/30 bg-surface/80 dark:bg-surface/80 backdrop-blur-xl shadow-lg bg-surface-container dark:bg-surface-container-low z-40">
<div class="px-6 mb-8">
<div class="font-headline-md text-headline-md font-bold text-primary dark:text-primary-fixed-dim mb-1">Nexus</div>
<div class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">AI Coordinator</div>
</div>
<div class="px-4 mb-8">
<button class="w-full flex items-center justify-center gap-2 bg-primary text-on-primary font-label-md text-label-md py-3 rounded-lg hover:scale-[1.02] transition-transform duration-200 active:scale-95 shadow-md">
<span class="material-symbols-outlined text-[18px]" data-icon="add">add</span>
                New Project
            </button>
</div>
<div class="flex-1 overflow-y-auto">
<ul class="space-y-1 font-label-md text-label-md">
<li class="">
<a class="flex items-center gap-3 bg-primary/10 dark:bg-primary-fixed/20 text-primary dark:text-primary-fixed-dim border-l-4 border-primary dark:border-primary-fixed-dim px-4 py-3 hover:bg-surface-container-high transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
                        Dashboard
                    </a>
</li>
<li class="">
<a class="flex items-center gap-3 text-on-surface-variant dark:text-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="view_kanban">view_kanban</span>
                        Kanban
                    </a>
</li>
<li class="">
<a class="flex items-center gap-3 text-on-surface-variant dark:text-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="timeline">timeline</span>
                        Timeline
                    </a>
</li>
<li class="">
<a class="flex items-center gap-3 text-on-surface-variant dark:text-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="error_med">error_med</span>
                        Conflict Feed
                    </a>
</li>
<li class="">
<a class="flex items-center gap-3 text-on-surface-variant dark:text-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="code">code</span>
                        GitHub
                    </a>
</li>
</ul>
</div>
<div class="mt-auto border-t border-outline-variant/30 pt-4">
<ul class="space-y-1 font-label-md text-label-md">
<li class="">
<a class="flex items-center gap-3 text-on-surface-variant dark:text-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
                        Settings
                    </a>
</li>
<li class="">
<a class="flex items-center gap-3 text-on-surface-variant dark:text-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors" href="#">
<span class="material-symbols-outlined" data-icon="help">help</span>
                        Support
                    </a>
</li>
</ul>
</div>
</nav>
<!-- Main Content Area -->
<main class="flex-1 md:ml-[240px] p-margin-mobile md:p-margin-desktop bg-surface-container-lowest min-h-screen">
<!-- Top Nav Ext for Desktop -->
<div class="hidden md:flex justify-end items-center mb-8 gap-4">
<button class="text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined" data-icon="notifications">notifications</span>
</button>
<img alt="User profile avatar" class="w-10 h-10 rounded-full border-2 border-primary/20" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDthXg_Lax768kgT62AoToEn61-EJFUuOmcsVDeah585nOqHS0vnXESnwuq-96wMc-pA8QRLIizKYVwTsFdkV6X9trwctp1o9djpeus3YZuahSs_M0crAadzIkfWIbTEJcxYSJBlSbk9DY0cYKXiVeBGLLV_1Dy-UUuN3wuFxG_bFG6Yhrhxbl2KHoy2oDUFI1U3oMIAwyXgVMBl-aPbS3fWJfbYiEXCfY7_3lX8L6Y3sNnHxtSzIi7OjaGAjSg0G99Ab2c65jdr1OV"/>
</div>
<div class="max-w-7xl mx-auto space-y-gutter">
<!-- AI Next Steps Section -->
<section class="glass-panel rounded-xl p-card-padding">
<div class="flex items-center justify-between mb-6">
<div class="flex items-center gap-3">
<div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
<span class="material-symbols-outlined" data-icon="auto_awesome">auto_awesome</span>
</div>
<h2 class="font-headline-md text-headline-md text-on-surface">My AI Next Steps</h2>
</div>
<button class="text-primary font-label-md text-label-md flex items-center gap-2 hover:bg-primary/5 px-4 py-2 rounded-lg transition-colors border border-primary/20">
<span class="material-symbols-outlined text-[16px]" data-icon="refresh">refresh</span>
                        Refresh Steps
                    </button>
</div>
<div class="space-y-4">
<div class="flex items-start gap-4 p-4 rounded-lg bg-surface hover:bg-surface-container-low transition-colors border border-surface-container-high">
<div class="flex-shrink-0 w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center font-label-md text-label-md text-on-surface-variant">1</div>
<div>
<h3 class="font-body-lg text-body-lg font-semibold text-on-surface mb-1">Review PR #421</h3>
<p class="font-body-md text-body-md text-on-surface-variant">Authentication flow updates require your approval before merging to staging.</p>
</div>
<button class="ml-auto text-primary p-2 hover:bg-primary/10 rounded-full transition-colors">
<span class="material-symbols-outlined" data-icon="arrow_forward">arrow_forward</span>
</button>
</div>
<div class="flex items-start gap-4 p-4 rounded-lg bg-surface hover:bg-surface-container-low transition-colors border border-surface-container-high">
<div class="flex-shrink-0 w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center font-label-md text-label-md text-on-surface-variant">2</div>
<div>
<h3 class="font-body-lg text-body-lg font-semibold text-on-surface mb-1">Resolve Merge Conflict</h3>
<p class="font-body-md text-body-md text-on-surface-variant">Conflict detected in \`api/routes.js\` between your branch and main.</p>
</div>
<button class="ml-auto text-primary p-2 hover:bg-primary/10 rounded-full transition-colors">
<span class="material-symbols-outlined" data-icon="arrow_forward">arrow_forward</span>
</button>
</div>
</div>
</section>
<!-- Bento Grid Layout -->
<div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
<!-- My Tasks -->
<section class="lg:col-span-2 glass-panel rounded-xl p-card-padding">
<div class="flex items-center justify-between mb-6">
<h2 class="font-headline-md text-headline-md text-on-surface">My Tasks</h2>
<button class="text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined" data-icon="filter_list">filter_list</span>
</button>
</div>
<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
<!-- To Do -->
<div class="bg-surface-container-low rounded-lg p-4 border border-outline-variant/20">
<h3 class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-4 flex items-center justify-between">
                                To Do <span class="bg-surface-container-highest px-2 py-0.5 rounded-full text-on-surface">3</span>
</h3>
<div class="space-y-3">
<div class="bg-surface p-3 rounded-lg shadow-sm border border-outline-variant/10 cursor-pointer hover:border-primary/30 transition-colors">
<p class="font-body-md text-body-md text-on-surface mb-2">Update database schema for v2</p>
<div class="flex items-center justify-between mt-3">
<span class="px-2 py-1 rounded-md text-[10px] font-semibold tracking-wider uppercase bg-error-container text-on-error-container">High Priority</span>
<span class="text-on-surface-variant font-label-md text-label-md">Oct 24</span>
</div>
</div>
<div class="bg-surface p-3 rounded-lg shadow-sm border border-outline-variant/10 cursor-pointer hover:border-primary/30 transition-colors">
<p class="font-body-md text-body-md text-on-surface mb-2">Write unit tests for Auth module</p>
<div class="flex items-center justify-between mt-3">
<span class="px-2 py-1 rounded-md text-[10px] font-semibold tracking-wider uppercase bg-[#fff4e5] text-[#d97706]">Medium</span>
<span class="text-on-surface-variant font-label-md text-label-md">Oct 26</span>
</div>
</div>
</div>
</div>
<!-- In Progress -->
<div class="bg-surface-container-low rounded-lg p-4 border border-outline-variant/20">
<h3 class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-4 flex items-center justify-between">
                                In Progress <span class="bg-primary-container text-on-primary-container px-2 py-0.5 rounded-full">1</span>
</h3>
<div class="space-y-3">
<div class="bg-surface p-3 rounded-lg shadow-sm border border-primary/30 cursor-pointer hover:border-primary/50 transition-colors">
<p class="font-body-md text-body-md text-on-surface mb-2">Implement responsive dashboard layout</p>
<div class="flex items-center justify-between mt-3">
<span class="px-2 py-1 rounded-md text-[10px] font-semibold tracking-wider uppercase bg-primary/10 text-primary">In Dev</span>
<span class="text-on-surface-variant font-label-md text-label-md">Today</span>
</div>
</div>
</div>
</div>
<!-- Done -->
<div class="bg-surface-container-low rounded-lg p-4 border border-outline-variant/20 opacity-75">
<h3 class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-4 flex items-center justify-between">
                                Done <span class="bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full">2</span>
</h3>
<div class="space-y-3">
<div class="bg-surface p-3 rounded-lg shadow-sm border border-outline-variant/10 line-through text-on-surface-variant">
<p class="font-body-md text-body-md mb-2">Fix navigation bug on mobile</p>
</div>
</div>
</div>
</div>
</section>
<!-- GitHub Activity & Conflicts Stack -->
<div class="space-y-gutter">
<!-- GitHub Activity -->
<section class="glass-panel rounded-xl p-card-padding">
<div class="flex items-center justify-between mb-6">
<div class="flex items-center gap-2">
<span class="material-symbols-outlined text-on-surface" data-icon="code">code</span>
<h2 class="font-headline-md text-headline-md text-on-surface">GitHub Activity</h2>
</div>
</div>
<div class="flex gap-2 mb-6 overflow-x-auto pb-2">
<div class="bg-surface-container-low px-3 py-1.5 rounded-full flex items-center gap-2 border border-outline-variant/20 whitespace-nowrap">
<span class="material-symbols-outlined text-[16px] text-secondary" data-icon="call_split">call_split</span>
<span class="font-label-md text-label-md text-on-surface">3 Open PRs</span>
</div>
<div class="bg-surface-container-low px-3 py-1.5 rounded-full flex items-center gap-2 border border-outline-variant/20 whitespace-nowrap">
<span class="material-symbols-outlined text-[16px] text-error" data-icon="bug_report">bug_report</span>
<span class="font-label-md text-label-md text-on-surface">2 Issues</span>
</div>
</div>
<ul class="space-y-4">
<li class="flex items-start gap-3">
<div class="mt-1 w-2 h-2 rounded-full bg-primary flex-shrink-0"></div>
<div>
<p class="font-body-md text-body-md text-on-surface leading-tight">feat: add authentication middleware</p>
<span class="font-label-md text-label-md text-on-surface-variant">2 hours ago</span>
</div>
</li>
<li class="flex items-start gap-3">
<div class="mt-1 w-2 h-2 rounded-full bg-outline-variant flex-shrink-0"></div>
<div>
<p class="font-body-md text-body-md text-on-surface leading-tight">fix: resolve sidebar rendering issue</p>
<span class="font-label-md text-label-md text-on-surface-variant">5 hours ago</span>
</div>
</li>
<li class="flex items-start gap-3">
<div class="mt-1 w-2 h-2 rounded-full bg-outline-variant flex-shrink-0"></div>
<div>
<p class="font-body-md text-body-md text-on-surface leading-tight">docs: update README installation steps</p>
<span class="font-label-md text-label-md text-on-surface-variant">Yesterday</span>
</div>
</li>
</ul>
</section>
<!-- My Conflicts -->
<section class="glass-panel rounded-xl p-card-padding">
<div class="flex items-center justify-between mb-4">
<div class="flex items-center gap-2 text-error">
<span class="material-symbols-outlined" data-icon="error">error</span>
<h2 class="font-headline-md text-headline-md text-on-surface">My Conflicts</h2>
</div>
<span class="bg-error-container text-on-error-container px-2 py-0.5 rounded-full font-label-md text-label-md">1</span>
</div>
<div class="bg-surface rounded-lg p-3 border border-error/20 hover:border-error/50 transition-colors cursor-pointer">
<div class="flex items-center justify-between mb-2">
<span class="font-label-md text-label-md text-error flex items-center gap-1">
<span class="material-symbols-outlined text-[14px]" data-icon="merge_type">merge_type</span> Merge Conflict
                                </span>
<span class="px-2 py-1 rounded-md text-[10px] font-semibold tracking-wider uppercase bg-[#fff4e5] text-[#d97706]">Open</span>
</div>
<p class="font-body-md text-body-md text-on-surface">api/routes.js (main vs feature/auth)</p>
</div>
</section>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;