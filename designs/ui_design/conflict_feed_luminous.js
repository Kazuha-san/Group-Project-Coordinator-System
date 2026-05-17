const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Conflict Feed</title>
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
                        "outline-variant": "#c7c4d7",
                        "tertiary-fixed-dim": "#ffb95f",
                        "on-surface": "#191c1e",
                        "on-secondary-fixed": "#002113",
                        "inverse-primary": "#c0c1ff",
                        "surface-container-lowest": "#ffffff",
                        "on-tertiary-fixed-variant": "#653e00",
                        "secondary-fixed-dim": "#4edea3",
                        "on-tertiary-fixed": "#2a1700",
                        "on-tertiary-container": "#fffbff",
                        "on-secondary": "#ffffff",
                        "surface-container": "#eceef0",
                        "secondary": "#006c49",
                        "outline": "#767586",
                        "primary-fixed": "#e1e0ff",
                        "surface-dim": "#d8dadc",
                        "on-primary-fixed-variant": "#2f2ebe",
                        "surface-variant": "#e0e3e5",
                        "on-background": "#191c1e",
                        "tertiary": "#825100",
                        "on-error": "#ffffff",
                        "inverse-surface": "#2d3133",
                        "on-secondary-fixed-variant": "#005236",
                        "on-primary-fixed": "#07006c",
                        "on-secondary-container": "#00714d",
                        "secondary-fixed": "#6ffbbe",
                        "primary": "#4648d4",
                        "secondary-container": "#6cf8bb",
                        "on-primary": "#ffffff",
                        "error-container": "#ffdad6",
                        "surface-container-high": "#e6e8ea",
                        "tertiary-fixed": "#ffddb8",
                        "surface-bright": "#f7f9fb",
                        "inverse-on-surface": "#eff1f3",
                        "primary-fixed-dim": "#c0c1ff",
                        "tertiary-container": "#a36700",
                        "surface-tint": "#494bd6",
                        "surface-container-highest": "#e0e3e5",
                        "primary-container": "#6063ee",
                        "on-surface-variant": "#464554",
                        "surface-container-low": "#f2f4f6",
                        "background": "#f7f9fb",
                        "error": "#ba1a1a",
                        "on-tertiary": "#ffffff",
                        "surface": "#f7f9fb",
                        "on-primary-container": "#fffbff",
                        "on-error-container": "#93000a"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "margin-mobile": "16px",
                        "gutter": "24px",
                        "card-padding": "24px",
                        "base-unit": "4px",
                        "margin-desktop": "32px"
                    },
                    "fontFamily": {
                        "headline-lg-mobile": ["Sora"],
                        "headline-xl": ["Sora"],
                        "headline-md": ["Sora"],
                        "body-lg": ["Sora"],
                        "headline-lg": ["Sora"],
                        "label-md": ["Sora"],
                        "body-md": ["Sora"]
                    },
                    "fontSize": {
                        "headline-lg-mobile": ["20px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "headline-xl": ["32px", { "lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "600" }],
                        "headline-md": ["20px", { "lineHeight": "1.4", "fontWeight": "600" }],
                        "body-lg": ["16px", { "lineHeight": "1.6", "fontWeight": "400" }],
                        "headline-lg": ["24px", { "lineHeight": "1.3", "fontWeight": "600" }],
                        "label-md": ["12px", { "lineHeight": "1", "letterSpacing": "0.05em", "fontWeight": "600" }],
                        "body-md": ["14px", { "lineHeight": "1.5", "fontWeight": "400" }]
                    }
                }
            }
        }
    </script>
<style>
        body {
            background-color: #f7f9fb;
        }
    </style>
</head>
<body class="bg-background text-on-background font-body-md min-h-screen">
<!-- SideNavBar -->
<nav class="hidden md:block h-screen w-64 fixed left-0 top-0 border-r border-outline-variant/30 bg-surface-container-lowest/80 dark:bg-inverse-surface/80 backdrop-blur-xl shadow-sm z-50">
<div class="flex flex-col h-full py-6">
<div class="px-6 mb-8 flex items-center gap-3">
<img alt="Nexus Logo" class="w-10 h-10 rounded-lg" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC4vw0msIdq0dcHT_QE-dZvviRlJGDMdRev5lefXqIB3vVMYtWOXTVuloRpCp3hAqva-Xgo_-OWiMXECEUKXRh2ll4kiVmYpPfJt9OIwmc5eVHGQD-wq9ZLXNs80DpqowifsCKluL3W_hOGXTfVIFkIX-fMqXf4juZheUJv701V8BNMcXxdLiFWw-gAAwwy_VaQWzFos0d173SdsVY1gz0GwsMCehmor3RTzm7u04BBxoWCfJ2OF3BuowmTeBHELkB42pYf86Mpu1kx"/>
<div>
<h1 class="font-headline-md text-headline-md font-bold text-on-surface dark:text-inverse-on-surface">Nexus</h1>
<p class="font-body-md text-body-md text-on-surface-variant text-sm">Work smarter</p>
</div>
</div>
<div class="flex-1 overflow-y-auto px-2 space-y-1">
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
<span class="font-body-md text-body-md">Dashboard</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="add_box">add_box</span>
<span class="font-body-md text-body-md">New Project</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="person_add">person_add</span>
<span class="font-body-md text-body-md">Join Project</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="history">history</span>
<span class="font-body-md text-body-md">Recent</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="calendar_month">calendar_month</span>
<span class="font-body-md text-body-md">Calendar</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="task_alt">task_alt</span>
<span class="font-body-md text-body-md">Tasks</span>
</a>
<!-- Active State -->
<a class="bg-primary-fixed-dim/20 text-primary border-l-4 border-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-r-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="query_stats" data-weight="fill" style="font-variation-settings: 'FILL' 1;">query_stats</span>
<span class="font-body-md text-body-md font-semibold">AI Analytics</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="group">group</span>
<span class="font-body-md text-body-md">Team</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg scale-100 active:scale-95 duration-200 ease-in-out" href="#">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
<span class="font-body-md text-body-md">Settings</span>
</a>
</div>
<div class="px-6 mt-auto pt-6">
<button class="w-full bg-gradient-to-r from-primary to-primary-container text-on-primary py-2 px-4 rounded-lg font-label-md hover:scale-[1.02] transition-transform shadow-md">Upgrade to Pro</button>
</div>
</div>
</nav>
<!-- TopNavBar -->
<header class="fixed top-0 right-0 w-full md:w-[calc(100%-16rem)] z-40 bg-surface/60 dark:bg-background/60 backdrop-blur-md bg-transparent flat no shadows">
<div class="flex justify-between items-center px-margin-mobile md:px-margin-desktop py-4">
<h2 class="font-headline-md text-headline-md font-bold text-on-surface dark:text-inverse-on-surface">Nexus Conflict Feed</h2>
<div class="flex items-center gap-4">
<button class="text-on-surface-variant hover:text-primary transition-colors duration-200">
<span class="material-symbols-outlined" data-icon="notifications">notifications</span>
</button>
<img alt="User Profile" class="w-9 h-9 rounded-full border border-outline-variant/30" src="https://lh3.googleusercontent.com/aida-public/AB6AXuChk-6evoQmN0Uf0qmJmYApPTxeg1gTjgsmhnrX3V-hOLGPDiNHNqNje0VZBjnA7DA9F84SdIvBQbn5q_NuGxlfZwaKrpPH0OJLVfhfwfCXoBu8TkS2tSSPhqTketbShOYyc145GqGQKlFlL3X_ZUjF_q1AKZVeUn8KkKIsdX1Js-CSLjc8gM5JbQ5wEu7VSYjv4S2nlKnLaVYbAiYcBCUMzOoUF4nd6K5Drz4r6CR-ZRYS4caJCvQ0HCidJVlFvrPBGWS5CJiVGtcR"/>
</div>
</div>
</header>
<!-- Main Content -->
<main class="pt-24 pb-12 px-margin-mobile md:px-margin-desktop md:ml-64 max-w-7xl mx-auto">
<!-- Header Section -->
<div class="mb-8">
<h1 class="font-headline-xl text-headline-xl text-on-surface mb-2">Attention Required</h1>
<p class="font-body-lg text-body-lg text-on-surface-variant">Review and resolve schedule and resource conflicts.</p>
</div>
<!-- Bento Grid Layout -->
<div class="grid grid-cols-1 md:grid-cols-12 gap-gutter">
<!-- High Priority Conflict (Spans 8 cols on desktop) -->
<div class="col-span-1 md:col-span-8 bg-surface-container-lowest border border-error-container/50 rounded-xl p-card-padding shadow-[0px_4px_20px_rgba(0,0,0,0.03)] relative overflow-hidden group">
<div class="absolute top-0 left-0 w-1 h-full bg-error"></div>
<div class="flex justify-between items-start mb-6">
<div class="flex items-center gap-3">
<div class="bg-error-container/20 p-2 rounded-lg text-error">
<span class="material-symbols-outlined" data-icon="calendar_clock">calendar_clock</span>
</div>
<div>
<h3 class="font-headline-md text-headline-md text-on-surface">Timeline Overlap: Backend API Migration</h3>
<p class="font-body-md text-body-md text-on-surface-variant mt-1">Resource allocation exceeds capacity by 40%</p>
</div>
</div>
<span class="bg-error-container text-on-error-container px-3 py-1 rounded-full font-label-md text-label-md">CRITICAL</span>
</div>
<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
<div class="bg-surface-container-low p-4 rounded-lg">
<p class="font-label-md text-label-md text-on-surface-variant mb-2">Current Sprint</p>
<p class="font-body-md text-body-md text-on-surface font-semibold">Database Restructure</p>
<div class="flex items-center gap-2 mt-2 text-sm text-on-surface-variant">
<span class="material-symbols-outlined text-sm" data-icon="person">person</span> Sarah J., Mike T.
                        </div>
</div>
<div class="bg-surface-container-low p-4 rounded-lg border border-error/20">
<p class="font-label-md text-label-md text-error mb-2">Conflicting Sprint</p>
<p class="font-body-md text-body-md text-on-surface font-semibold">Auth Service Update</p>
<div class="flex items-center gap-2 mt-2 text-sm text-on-surface-variant">
<span class="material-symbols-outlined text-sm" data-icon="person">person</span> Sarah J. <span class="text-error font-medium">(Overbooked)</span>
</div>
</div>
</div>
<!-- AI Resolution Suggestion -->
<div class="bg-surface-bright border border-outline-variant/30 rounded-lg p-4 flex gap-4 items-start">
<div class="text-primary mt-1">
<span class="material-symbols-outlined" data-icon="smart_toy">smart_toy</span>
</div>
<div class="flex-1">
<p class="font-label-md text-label-md text-primary mb-1">AI SUGGESTION</p>
<p class="font-body-md text-body-md text-on-surface mb-3">Delay 'Auth Service Update' by 3 days. This resolves Sarah's overallocation while keeping the critical path intact.</p>
<div class="flex gap-3">
<button class="bg-primary hover:bg-primary-container text-on-primary px-4 py-2 rounded-lg font-label-md text-label-md transition-colors shadow-sm">Apply Suggestion</button>
<button class="bg-surface-container hover:bg-surface-container-high text-on-surface px-4 py-2 rounded-lg font-label-md text-label-md transition-colors border border-outline-variant/50">Manual Resolve</button>
</div>
</div>
</div>
</div>
<!-- Medium Priority Conflict (Spans 4 cols on desktop) -->
<div class="col-span-1 md:col-span-4 bg-surface-container-lowest border border-[#d97706]/20 rounded-xl p-card-padding shadow-[0px_4px_20px_rgba(0,0,0,0.03)] relative overflow-hidden">
<div class="absolute top-0 left-0 w-1 h-full bg-[#d97706]"></div>
<div class="flex justify-between items-start mb-4">
<div class="bg-[#fff4e5] p-2 rounded-lg text-[#d97706]">
<span class="material-symbols-outlined" data-icon="account_tree">account_tree</span>
</div>
<span class="bg-[#fff4e5] text-[#d97706] px-3 py-1 rounded-full font-label-md text-label-md">WARNING</span>
</div>
<h3 class="font-headline-md text-headline-md text-on-surface mb-2">Dependency Block</h3>
<p class="font-body-md text-body-md text-on-surface-variant mb-6">Frontend UI tasks are waiting on incomplete API endpoints.</p>
<div class="space-y-3 mb-6">
<div class="flex justify-between items-center bg-surface-container-low p-3 rounded-lg">
<span class="font-body-md text-body-md text-on-surface">API Endpoints</span>
<span class="font-label-md text-label-md text-[#d97706] bg-[#fff4e5] px-2 py-1 rounded">DELAYED</span>
</div>
<div class="flex justify-between items-center bg-surface-container-low p-3 rounded-lg">
<span class="font-body-md text-body-md text-on-surface">UI Implementation</span>
<span class="font-label-md text-label-md text-on-surface-variant bg-surface-variant px-2 py-1 rounded">BLOCKED</span>
</div>
</div>
<button class="w-full bg-surface-container hover:bg-surface-container-high text-on-surface py-2 rounded-lg font-label-md text-label-md transition-colors border border-outline-variant/50">View Details</button>
</div>
<!-- Low Priority / Resolved Conflicts Area (Spans 12 cols) -->
<div class="col-span-1 md:col-span-12 mt-4">
<h2 class="font-headline-lg text-headline-lg text-on-surface mb-4">Recent Resolutions</h2>
<div class="grid grid-cols-1 md:grid-cols-3 gap-gutter">
<!-- Resolved Card 1 -->
<div class="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-card-padding shadow-[0px_4px_20px_rgba(0,0,0,0.03)] opacity-80">
<div class="flex items-center gap-3 mb-3">
<span class="material-symbols-outlined text-secondary" data-icon="check_circle">check_circle</span>
<h4 class="font-body-lg text-body-lg text-on-surface font-semibold">Meeting Room Double Booking</h4>
</div>
<p class="font-body-md text-body-md text-on-surface-variant text-sm mb-3">Moved Design Review to Room B.</p>
<p class="font-label-md text-label-md text-outline">Resolved 2h ago</p>
</div>
<!-- Resolved Card 2 -->
<div class="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-card-padding shadow-[0px_4px_20px_rgba(0,0,0,0.03)] opacity-80">
<div class="flex items-center gap-3 mb-3">
<span class="material-symbols-outlined text-secondary" data-icon="check_circle">check_circle</span>
<h4 class="font-body-lg text-body-lg text-on-surface font-semibold">Budget Allocation Overlap</h4>
</div>
<p class="font-body-md text-body-md text-on-surface-variant text-sm mb-3">Reallocated marketing spend to Q3.</p>
<p class="font-label-md text-label-md text-outline">Resolved 5h ago by AI</p>
</div>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;