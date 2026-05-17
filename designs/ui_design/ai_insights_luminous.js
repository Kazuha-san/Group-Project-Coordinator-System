const html = `<!DOCTYPE html>

<html class="dark" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>AI Insights - ProjectSync</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<style>
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
        }
    </style>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "on-tertiary-fixed-variant": "#653e00",
                        "on-tertiary-container": "#d97706",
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
                        "tertiary": "#e67e22",
                        "primary": "#4648d4",
                        "on-primary-fixed": "#07006c",
                        "surface-variant": "#e0e3e5",
                        "tertiary-container": "#fff4e5",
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
</head>
<body class="bg-background text-on-background font-body-md min-h-screen flex antialiased">
<!-- SideNavBar (Hidden on Mobile, Visible on Desktop) -->
<nav class="hidden md:flex flex-col h-screen w-64 fixed left-0 top-0 border-r border-outline-variant dark:border-outline/20 bg-surface/80 dark:bg-surface-dim/80 backdrop-blur-xl shadow-sm z-50 p-4">
<div class="mb-8 flex items-center gap-3">
<div class="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-on-primary font-headline-md">
<span class="material-symbols-outlined" data-icon="sync">sync</span>
</div>
<div>
<h1 class="font-headline-md text-headline-md font-bold text-primary dark:text-primary-fixed-dim">Nexus</h1>
<p class="font-label-md text-label-md text-on-surface-variant">Student Workspace</p>
</div>
</div>
<div class="flex flex-col gap-2 flex-grow">
<!-- Inactive Tab -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high dark:hover:bg-surface-container-highest" href="#">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
<span class="font-label-md text-label-md">Dashboard</span>
</a>
<!-- Inactive Tab -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high dark:hover:bg-surface-container-highest" href="#">
<span class="material-symbols-outlined" data-icon="assignment">assignment</span>
<span class="font-label-md text-label-md">Tasks</span>
</a>
<!-- Inactive Tab -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high dark:hover:bg-surface-container-highest" href="#">
<span class="material-symbols-outlined" data-icon="code">code</span>
<span class="font-label-md text-label-md">GitHub</span>
</a>
<!-- Inactive Tab -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high dark:hover:bg-surface-container-highest" href="#">
<span class="material-symbols-outlined" data-icon="warning">warning</span>
<span class="font-label-md text-label-md">Conflicts</span>
</a>
<!-- Active Tab -->
<a class="flex items-center gap-3 px-4 py-3 text-primary dark:text-primary-fixed-dim bg-primary/10 dark:bg-primary-fixed-dim/10 rounded-xl relative before:absolute before:left-0 before:w-1 before:h-6 before:bg-primary before:rounded-full" href="#">
<span class="material-symbols-outlined" data-icon="psychology">psychology</span>
<span class="font-label-md text-label-md">AI Insights</span>
</a>
<!-- Inactive Tab -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high dark:hover:bg-surface-container-highest" href="#">
<span class="material-symbols-outlined" data-icon="groups">groups</span>
<span class="font-label-md text-label-md">Team</span>
</a>
<!-- Inactive Tab -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high dark:hover:bg-surface-container-highest" href="#">
<span class="material-symbols-outlined" data-icon="timeline">timeline</span>
<span class="font-label-md text-label-md">Timeline</span>
</a>
</div>
<button class="mt-auto w-full py-3 bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-xl font-label-md text-label-md hover:scale-[1.02] transition-transform duration-200 shadow-md">
            New Project
        </button>
</nav>
<!-- TopNavBar (Visible on Desktop) -->
<header class="hidden md:flex fixed top-0 right-0 left-64 h-16 border-b border-outline-variant dark:border-outline/20 shadow-none z-40 bg-surface/80 dark:bg-surface-dim/80 backdrop-blur-xl justify-between items-center px-8 w-[calc(100%-16rem)]">
<div class="flex-1 max-w-md relative">
<span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
<input class="w-full bg-surface-container-low border-none rounded-full py-2 pl-10 pr-4 text-body-md font-body-md focus:ring-2 focus:ring-primary outline-none transition-all" placeholder="Search insights..." type="text"/>
</div>
<div class="flex items-center gap-4">
<button class="text-on-surface-variant dark:text-outline hover:bg-surface-container-high dark:hover:bg-surface-container-highest rounded-full p-2 transition-all">
<span class="material-symbols-outlined" data-icon="notifications">notifications</span>
</button>
<button class="text-on-surface-variant dark:text-outline hover:bg-surface-container-high dark:hover:bg-surface-container-highest rounded-full p-2 transition-all">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
</button>
<div class="w-8 h-8 rounded-full bg-primary-container overflow-hidden ml-2 cursor-pointer border border-outline-variant">
<img alt="User Profile" class="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCWRzf7uf9cwj8K-mkkUhln_7vsZ1hQxqK14hdfOiTG-wXCawtHeTJwdHRqlzVNVbLWVi-kPqqhBe2nsxF0_GT4j4_rsx4zdAaoI1DqV1dHvLN1jgM-_EDpxogWcU67GiwI6nWOZwfUV09qAEjGCZx9UjpNOc_g4DLWB35CZXO6Er2UbzFxh2QFuHttS4HUoeKrQFX_Cfyssc6hZ7sLO-oVuPkKIBmjya185WAGIbfhKjIPAt32S6vAMpO282tGxJVs-JZhW2I9cdvE"/>
</div>
</div>
</header>
<!-- Main Content Canvas -->
<main class="flex-1 w-full md:pl-64 pt-4 md:pt-20 px-4 md:px-8 pb-20 md:pb-8 max-w-7xl mx-auto overflow-y-auto">
<!-- Header Section -->
<div class="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
<div>
<h2 class="font-headline-xl text-headline-xl text-on-background mb-2">AI Insights</h2>
<p class="font-body-md text-body-md text-on-surface-variant">Predictive analysis for Nexus Alpha.</p>
</div>
<!-- AI Pulse Status -->
<div class="flex items-center gap-3 bg-surface-container-lowest border border-surface-variant p-3 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] backdrop-blur-md">
<div class="relative flex h-3 w-3">
<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
<span class="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
</div>
<span class="font-label-md text-label-md text-on-background uppercase tracking-widest">AI Pulse: Active</span>
</div>
</div>
<!-- Bento Grid Layout -->
<div class="grid grid-cols-1 md:grid-cols-12 gap-6">
<!-- Overview Card (Spans 8 columns) -->
<div class="md:col-span-8 bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0px_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between">
<div class="flex justify-between items-center mb-6">
<h3 class="font-headline-md text-headline-md text-on-background flex items-center gap-2">
<span class="material-symbols-outlined text-primary" data-icon="auto_graph">auto_graph</span>
                        Velocity Forecast
                    </h3>
<button class="text-on-surface-variant hover:text-primary transition-colors">
<span class="material-symbols-outlined" data-icon="more_horiz">more_horiz</span>
</button>
</div>
<div class="h-64 bg-surface-container-low rounded-lg w-full flex items-center justify-center border border-outline-variant/30 relative overflow-hidden">
<!-- Placeholder for Glowing Line Chart -->
<div class="absolute inset-0 bg-gradient-to-tr from-primary/5 to-secondary/5"></div>
<p class="text-on-surface-variant font-body-md z-10">[Glowing Line Chart Visualization Placeholder]</p>
</div>
<div class="mt-6 flex justify-between items-center pt-4 border-t border-outline-variant/30">
<div class="flex gap-4">
<div class="flex flex-col">
<span class="font-label-md text-label-md text-on-surface-variant mb-1">Current Sprint</span>
<span class="font-headline-md text-headline-md text-secondary">92 pts</span>
</div>
<div class="w-px h-10 bg-outline-variant/50"></div>
<div class="flex flex-col">
<span class="font-label-md text-label-md text-on-surface-variant mb-1">Predicted Next</span>
<span class="font-headline-md text-headline-md text-on-background">105 pts</span>
</div>
</div>
</div>
</div>
<!-- Conflict Prediction Card (Spans 4 columns) -->
<div class="md:col-span-4 bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0px_4px_20px_rgba(0,0,0,0.03)] flex flex-col bg-gradient-to-br from-error-container/20 to-surface-container-lowest">
<div class="flex justify-between items-start mb-4">
<div class="w-10 h-10 rounded-full bg-error-container flex items-center justify-center text-on-error-container">
<span class="material-symbols-outlined" data-icon="merge">merge</span>
</div>
<span class="px-2 py-1 bg-error-container text-on-error-container rounded-full font-label-md text-label-md text-[10px]">High Risk</span>
</div>
<h3 class="font-headline-md text-headline-md text-on-background mb-2">Conflict Predictions</h3>
<p class="font-body-md text-body-md text-on-surface-variant mb-6 flex-grow">Predictive analysis for Nexus Alpha.</p>
<div class="space-y-3">
<div class="bg-surface-container p-3 rounded-lg flex items-center justify-between border border-outline-variant/30">
<div class="flex items-center gap-2">
<span class="material-symbols-outlined text-outline text-sm" data-icon="commit">commit</span>
<span class="font-body-md text-body-md text-on-background text-sm">auth-refactor</span>
</div>
<span class="text-error font-label-md text-label-md">82% Risk</span>
</div>
<div class="bg-surface-container p-3 rounded-lg flex items-center justify-between border border-outline-variant/30">
<div class="flex items-center gap-2">
<span class="material-symbols-outlined text-outline text-sm" data-icon="commit">commit</span>
<span class="font-body-md text-body-md text-on-background text-sm">ui-updates</span>
</div>
<span class="text-tertiary font-label-md text-label-md">45% Risk</span>
</div>
</div>
</div>
<!-- Likely Bottlenecks (Spans 6 columns) -->
<div class="md:col-span-6 bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0px_4px_20px_rgba(0,0,0,0.03)]">
<h3 class="font-headline-md text-headline-md text-on-background mb-6 flex items-center gap-2">
<span class="material-symbols-outlined text-tertiary" data-icon="hourglass_empty">hourglass_empty</span>
                    Likely Bottlenecks
                </h3>
<div class="space-y-4">
<!-- Progress Item 1 -->
<div>
<div class="flex justify-between font-body-md text-body-md mb-1 text-sm">
<span class="text-on-background font-semibold">Backend API Integration</span>
<span class="text-tertiary font-semibold">Critical Path</span>
</div>
<div class="w-full bg-tertiary/10 rounded-full h-2">
<div class="bg-tertiary h-2 rounded-full" style="width: 85%"></div>
</div>
<p class="text-xs font-body-md text-on-surface-variant mt-1">Delayed by 2 days. Dependent on external DB setup.</p>
</div>
<!-- Progress Item 2 -->
<div>
<div class="flex justify-between font-body-md text-body-md mb-1 text-sm">
<span class="text-on-background font-semibold">Figma to React Sync</span>
<span class="text-on-surface-variant">Moderate</span>
</div>
<div class="w-full bg-primary/10 rounded-full h-2">
<div class="bg-primary h-2 rounded-full" style="width: 60%"></div>
</div>
<p class="text-xs font-body-md text-on-surface-variant mt-1">Component library update required before proceeding.</p>
</div>
</div>
</div>
<!-- Team Sentiment/Health (Spans 6 columns) -->
<div class="md:col-span-6 bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0px_4px_20px_rgba(0,0,0,0.03)] flex flex-row items-center gap-6">
<div class="w-1/3 flex justify-center">
<!-- Placeholder for Donut Chart -->
<div class="w-32 h-32 rounded-full border-8 border-secondary border-t-tertiary border-r-primary flex items-center justify-center shadow-inner relative">
<div class="absolute inset-2 bg-surface-container-lowest rounded-full shadow-sm flex items-center justify-center flex-col">
<span class="font-headline-md text-headline-md text-on-background">92</span>
<span class="font-label-md text-label-md text-on-surface-variant text-[10px]">Score</span>
</div>
</div>
</div>
<div class="w-2/3">
<h3 class="font-headline-md text-headline-md text-on-background mb-2 flex items-center gap-2">
<span class="material-symbols-outlined text-secondary" data-icon="health_and_safety">health_and_safety</span>
                        Project Health
                    </h3>
<p class="font-body-md text-body-md text-on-surface-variant mb-4 text-sm">Predictive analysis for Nexus Alpha.</p>
<div class="flex gap-2 flex-wrap">
<span class="px-3 py-1 bg-secondary-container text-on-secondary-container rounded-full font-label-md text-label-md text-xs">High Test Coverage</span>
<span class="px-3 py-1 bg-tertiary-container text-on-tertiary-container rounded-full font-label-md text-label-md text-xs">Slow PRs</span>
</div>
</div>
</div>
</div>
</main>
<!-- BottomNavBar (Visible only on Mobile) -->
<nav class="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-surface/80 backdrop-blur-xl border-t border-outline-variant z-50 flex justify-around items-center px-2">
<a class="flex flex-col items-center gap-1 p-2 text-on-surface-variant" href="#">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
<span class="text-[10px] font-label-md">Dashboard</span>
</a>
<a class="flex flex-col items-center gap-1 p-2 text-primary font-bold" href="#">
<span class="material-symbols-outlined" data-icon="psychology">psychology</span>
<span class="text-[10px] font-label-md">AI Insights</span>
</a>
<a class="flex flex-col items-center gap-1 p-2 text-on-surface-variant" href="#">
<span class="material-symbols-outlined" data-icon="warning">warning</span>
<span class="text-[10px] font-label-md">Conflicts</span>
</a>
<a class="flex flex-col items-center gap-1 p-2 text-on-surface-variant" href="#">
<span class="material-symbols-outlined" data-icon="groups">groups</span>
<span class="text-[10px] font-label-md">Team</span>
</a>
</nav>
</body></html>`;
export default html;