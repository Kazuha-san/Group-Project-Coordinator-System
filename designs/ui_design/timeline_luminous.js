const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Timeline &amp; Milestones</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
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
        body { font-family: 'Sora', sans-serif; background-color: #F8FAFC; }
        .bento-card {
            background-color: white;
            border: 1px solid #F1F5F9;
            box-shadow: 0px 4px 20px rgba(0,0,0,0.03);
            border-radius: 1.5rem;
            padding: 24px;
        }
        .glass-panel {
            background: rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
        }
    </style>
</head>
<body class="bg-background text-on-background antialiased flex">
<!-- SideNavBar -->
<nav class="hidden md:flex flex-col h-screen w-64 fixed left-0 top-0 bg-surface/80 dark:bg-surface-dim/80 backdrop-blur-xl border-r border-outline-variant dark:border-outline/20 shadow-sm z-50">
<div class="flex flex-col h-full p-4">
<div class="mb-8 px-4 flex items-center gap-3">
<div class="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-on-primary font-bold">P</div>
<div>
<h1 class="font-headline-md text-headline-md font-bold text-primary dark:text-primary-fixed-dim">Nexus</h1>
<p class="font-label-md text-label-md text-on-surface-variant">Student Workspace</p>
</div>
</div>
<button class="mb-6 w-full py-3 bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-xl font-label-md text-label-md hover:scale-[1.02] transition-transform duration-200 active:scale-95 flex items-center justify-center gap-2 shadow-md">
<span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">add</span>
                New Project
            </button>
<div class="flex flex-col gap-2 flex-grow">
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high" href="#">
<span class="material-symbols-outlined">dashboard</span>
<span class="font-label-md text-label-md">Dashboard</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high" href="#">
<span class="material-symbols-outlined">assignment</span>
<span class="font-label-md text-label-md">Tasks</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high" href="#">
<span class="material-symbols-outlined">code</span>
<span class="font-label-md text-label-md">GitHub</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high" href="#">
<span class="material-symbols-outlined">warning</span>
<span class="font-label-md text-label-md">Conflicts</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high" href="#">
<span class="material-symbols-outlined">psychology</span>
<span class="font-label-md text-label-md">AI Insights</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant dark:text-outline hover:text-primary dark:hover:text-primary-fixed-dim transition-colors rounded-xl hover:bg-surface-container-high" href="#">
<span class="material-symbols-outlined">groups</span>
<span class="font-label-md text-label-md">Team</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-primary dark:text-primary-fixed-dim bg-primary/10 dark:bg-primary-fixed-dim/10 rounded-xl relative before:absolute before:left-0 before:w-1 before:h-6 before:bg-primary before:rounded-full" href="#">
<span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">timeline</span>
<span class="font-label-md text-label-md">Timeline</span>
</a>
</div>
</div>
</nav>
<!-- TopNavBar -->
<header class="hidden md:flex fixed top-0 right-0 left-64 h-16 bg-surface/80 dark:bg-surface-dim/80 backdrop-blur-xl border-b border-outline-variant dark:border-outline/20 shadow-none z-40">
<div class="flex justify-between items-center px-8 h-full w-full">
<div class="flex items-center bg-surface-container-low rounded-full px-4 py-2 w-64 border border-outline-variant focus-within:border-primary transition-colors">
<span class="material-symbols-outlined text-outline mr-2">search</span>
<input class="bg-transparent border-none outline-none font-body-md text-body-md text-on-surface w-full placeholder-outline" placeholder="Search milestones..." type="text"/>
</div>
<div class="flex items-center gap-4">
<button class="text-on-surface-variant hover:bg-surface-container-high rounded-full p-2 transition-all active:scale-90 duration-200">
<span class="material-symbols-outlined">notifications</span>
</button>
<button class="text-on-surface-variant hover:bg-surface-container-high rounded-full p-2 transition-all active:scale-90 duration-200">
<span class="material-symbols-outlined">settings</span>
</button>
<div class="w-8 h-8 rounded-full overflow-hidden ml-2 border border-outline-variant">
<img alt="User Profile" class="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC7qcvmXUwmAsxV1JYqom5YgCTXmELIq6cAcOeNjrP_kClX5fkbuDq4wcO0ZHoIwdvvmnro3rbse0Jy7-VgfhKhYCTv6QRfs_wfClSFNjCQBak1qTO2Pgks7IoJ_ImAVWf37XPFRxSLx2MSDW8dRbEqd3szhwsx_XLC9PKUrxc1F9T8olh4sXgmvWXdTsu7iuzCLFmQLBlZPXzshckfpI5udPMY08hsqvUq9_r7kOA921B5QxGrBN2TXyqrnagk6LdiwH3JI9LsGNf9"/>
</div>
</div>
</div>
</header>
<!-- Main Content Canvas -->
<main class="flex-1 w-full md:ml-64 pt-20 md:pt-24 px-4 md:px-8 pb-12 overflow-x-hidden">
<!-- Page Header -->
<div class="mb-8 flex justify-between items-end">
<div>
<h2 class="font-headline-xl text-headline-xl text-on-background mb-2">Timeline &amp; Milestones</h2>
<p class="font-body-lg text-body-lg text-on-surface-variant">Track project phases and upcoming deadlines.</p>
</div>
<div class="flex gap-3">
<button class="px-4 py-2 bg-surface-container-low text-on-surface rounded-full font-label-md text-label-md hover:bg-surface-container-high transition-colors border border-outline-variant">
                    Export
                </button>
</div>
</div>
<!-- Bento Grid Layout -->
<div class="grid grid-cols-1 md:grid-cols-12 gap-6">
<!-- Horizontal Gantt Chart (Spans full width or 8 cols) -->
<div class="bento-card md:col-span-12 xl:col-span-8 flex flex-col h-[400px]">
<div class="flex justify-between items-center mb-6">
<h3 class="font-headline-md text-headline-md text-on-surface">Project Phases</h3>
<div class="flex gap-2 bg-surface-container-low p-1 rounded-full">
<button class="px-4 py-1.5 bg-white shadow-sm rounded-full font-label-md text-label-md text-primary">Q3</button>
<button class="px-4 py-1.5 rounded-full font-label-md text-label-md text-on-surface-variant hover:text-on-surface">Q4</button>
</div>
</div>
<!-- Gantt Area -->
<div class="relative flex-1 overflow-x-auto overflow-y-hidden border border-outline-variant rounded-xl bg-surface-bright">
<!-- Timeline Grid Background -->
<div class="absolute inset-0 flex">
<div class="flex-1 border-r border-outline-variant border-dashed opacity-50 relative"><span class="absolute bottom-2 text-xs text-outline font-label-md ml-2">Jul</span></div>
<div class="flex-1 border-r border-outline-variant border-dashed opacity-50 relative"><span class="absolute bottom-2 text-xs text-outline font-label-md ml-2">Aug</span></div>
<div class="flex-1 border-r border-outline-variant border-dashed opacity-50 relative"><span class="absolute bottom-2 text-xs text-outline font-label-md ml-2">Sep</span></div>
<div class="flex-1 relative"><span class="absolute bottom-2 text-xs text-outline font-label-md ml-2">Oct</span></div>
</div>
<!-- Today Indicator -->
<div class="absolute top-0 bottom-0 left-[45%] w-px bg-error z-10">
<div class="absolute -top-1 -translate-x-1/2 bg-error text-on-error text-[10px] px-2 py-0.5 rounded-full font-label-md">Today</div>
</div>
<!-- Gantt Bars -->
<div class="absolute top-8 left-0 right-0 flex flex-col gap-6 px-4 z-20">
<!-- Phase 1: Research -->
<div class="relative h-10 w-full flex items-center">
<div class="absolute left-0 w-[30%] h-8 bg-surface-variant rounded-full flex items-center px-4 overflow-hidden border border-outline/20">
<div class="absolute left-0 top-0 bottom-0 w-full bg-primary/30"></div>
<span class="font-label-md text-label-md text-on-surface relative z-10 truncate">Research &amp; Discovery</span>
</div>
</div>
<!-- Phase 2: Design -->
<div class="relative h-10 w-full flex items-center">
<div class="absolute left-[25%] w-[40%] h-8 bg-surface-variant rounded-full flex items-center px-4 overflow-hidden shadow-sm border border-primary/20">
<div class="absolute left-0 top-0 bottom-0 w-[60%] bg-primary"></div>
<span class="font-label-md text-label-md text-on-surface relative z-10 truncate mix-blend-difference text-white">UX/UI Design</span>
</div>
</div>
<!-- Phase 3: Development -->
<div class="relative h-10 w-full flex items-center">
<div class="absolute left-[50%] w-[35%] h-8 bg-surface-container-low rounded-full flex items-center px-4 border border-outline-variant border-dashed">
<span class="font-label-md text-label-md text-outline truncate">Core Development</span>
</div>
</div>
<!-- Phase 4: Launch -->
<div class="relative h-10 w-full flex items-center">
<div class="absolute left-[80%] w-[15%] h-8 bg-[#fff4e5] rounded-full flex items-center px-4 border border-[#e67e22]/30">
<span class="font-label-md text-label-md text-[#d97706] truncate">Beta Launch</span>
</div>
</div>
</div>
</div>
</div>
<!-- Upcoming Milestones List -->
<div class="bento-card md:col-span-12 xl:col-span-4 flex flex-col h-[400px]">
<div class="flex justify-between items-center mb-6">
<h3 class="font-headline-md text-headline-md text-on-surface">Upcoming</h3>
<button class="text-primary hover:bg-primary/10 p-1 rounded-full transition-colors">
<span class="material-symbols-outlined">more_vert</span>
</button>
</div>
<div class="flex-1 overflow-y-auto pr-2 space-y-4">
<!-- Milestone Item 1 -->
<div class="p-4 rounded-xl border border-primary/20 bg-primary/5 flex items-start gap-4">
<div class="bg-primary text-on-primary w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm">
<span class="material-symbols-outlined text-sm">palette</span>
</div>
<div class="flex-1">
<h4 class="font-label-md text-label-md text-on-surface mb-1">Design Handoff</h4>
<p class="font-body-md text-body-md text-on-surface-variant text-sm">Finalize high-fidelity mockups for dev team.</p>
</div>
<div class="bg-error-container text-on-error-container px-2 py-1 rounded-md font-label-md text-[10px] whitespace-nowrap">
                            3 Days Left
                        </div>
</div>
<!-- Milestone Item 2 -->
<div class="p-4 rounded-xl border border-outline-variant bg-surface-bright flex items-start gap-4">
<div class="bg-surface-variant text-on-surface-variant w-10 h-10 rounded-full flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-sm">dns</span>
</div>
<div class="flex-1">
<h4 class="font-label-md text-label-md text-on-surface mb-1">Database Schema Setup</h4>
<p class="font-body-md text-body-md text-on-surface-variant text-sm">Initialize production db architecture.</p>
</div>
<div class="bg-surface-container-highest text-on-surface-variant px-2 py-1 rounded-md font-label-md text-[10px] whitespace-nowrap">
                            12 Days Left
                        </div>
</div>
<!-- Milestone Item 3 -->
<div class="p-4 rounded-xl border border-outline-variant bg-surface-bright flex items-start gap-4">
<div class="bg-surface-variant text-on-surface-variant w-10 h-10 rounded-full flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-sm">rocket_launch</span>
</div>
<div class="flex-1">
<h4 class="font-label-md text-label-md text-on-surface mb-1">Beta Release</h4>
<p class="font-body-md text-body-md text-on-surface-variant text-sm">Deploy v0.9 to staging environment.</p>
</div>
<div class="bg-surface-container-highest text-on-surface-variant px-2 py-1 rounded-md font-label-md text-[10px] whitespace-nowrap">
                            28 Days Left
                        </div>
</div>
</div>
</div>
<!-- Milestone Completion Metric -->
<div class="bento-card md:col-span-6 xl:col-span-4 flex flex-col justify-center items-center text-center p-8 relative overflow-hidden group">
<div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
<h3 class="font-headline-md text-headline-md text-on-surface mb-2 relative z-10">Overall Completion</h3>
<div class="relative w-32 h-32 my-4 flex items-center justify-center">
<!-- Circular Progress (Fake SVG visually) -->
<div class="absolute inset-0 rounded-full border-8 border-surface-container-high"></div>
<div class="absolute inset-0 rounded-full border-8 border-primary border-t-transparent border-r-transparent rotate-45"></div>
<span class="font-headline-xl text-headline-xl text-primary font-bold">64%</span>
</div>
<p class="font-body-md text-body-md text-on-surface-variant relative z-10">14 of 22 milestones reached</p>
</div>
<!-- Quick Stats / Health -->
<div class="bento-card md:col-span-6 xl:col-span-8 flex flex-col justify-center">
<h3 class="font-headline-md text-headline-md text-on-surface mb-6">Timeline Health</h3>
<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
<div class="p-4 rounded-xl bg-secondary/10 border border-secondary/20">
<div class="flex items-center gap-2 mb-2 text-secondary">
<span class="material-symbols-outlined text-sm">check_circle</span>
<span class="font-label-md text-label-md uppercase">On Track</span>
</div>
<div class="font-headline-lg text-headline-lg text-on-surface">8</div>
<div class="font-body-md text-body-md text-on-surface-variant text-sm">Tasks this week</div>
</div>
<div class="p-4 rounded-xl bg-[#fff4e5] border border-[#e67e22]/20">
<div class="flex items-center gap-2 mb-2 text-[#d97706]">
<span class="material-symbols-outlined text-sm">schedule</span>
<span class="font-label-md text-label-md uppercase">At Risk</span>
</div>
<div class="font-headline-lg text-headline-lg text-on-surface">2</div>
<div class="font-body-md text-body-md text-on-surface-variant text-sm">Approaching deadline</div>
</div>
<div class="p-4 rounded-xl bg-error/10 border border-error/20">
<div class="flex items-center gap-2 mb-2 text-error">
<span class="material-symbols-outlined text-sm">error</span>
<span class="font-label-md text-label-md uppercase">Delayed</span>
</div>
<div class="font-headline-lg text-headline-lg text-on-surface">1</div>
<div class="font-body-md text-body-md text-on-surface-variant text-sm">Requires attention</div>
</div>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;