const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Leader Dashboard</title>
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
                    "headline-md": ["20px", {"lineHeight": "1.4", "fontWeight": "600"}],
                    "headline-lg-mobile": ["20px", {"lineHeight": "1.3", "fontWeight": "600"}],
                    "body-md": ["14px", {"lineHeight": "1.5", "fontWeight": "400"}],
                    "body-lg": ["16px", {"lineHeight": "1.6", "fontWeight": "400"}],
                    "headline-xl": ["32px", {"lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "600"}],
                    "headline-lg": ["24px", {"lineHeight": "1.3", "fontWeight": "600"}],
                    "label-md": ["12px", {"lineHeight": "1", "letterSpacing": "0.05em", "fontWeight": "600"}]
            }
          }
        }
      }
    </script>
<style>
        body { font-family: 'Sora', sans-serif; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    </style>
</head>
<body class="bg-surface text-on-surface flex min-h-screen">
<!-- SideNavBar -->
<nav class="hidden md:flex fixed left-0 top-0 bottom-0 w-[240px] flex-col py-6 border-r border-outline-variant/30 bg-surface/80 backdrop-blur-xl shadow-lg z-40">
<div class="px-4 mb-8">
<h1 class="font-headline-md text-headline-md font-bold text-primary">Nexus</h1>
<p class="font-label-md text-label-md text-on-surface-variant mt-1">AI Coordinator</p>
</div>
<div class="px-4 mb-6">
<button class="w-full py-3 px-4 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:scale-[1.02] transition-transform duration-200 flex items-center justify-center gap-2">
<span class="material-symbols-outlined text-[18px]">add</span>
                New Project
            </button>
</div>
<div class="flex-1 flex flex-col gap-1 overflow-y-auto hide-scrollbar">
<a class="flex items-center gap-3 bg-primary/10 text-primary border-l-4 border-primary px-4 py-3 font-label-md text-label-md" href="#">
<span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">dashboard</span>
                Dashboard
            </a>
<a class="flex items-center gap-3 text-on-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors font-label-md text-label-md hover:scale-[1.02] active:scale-[0.98]" href="#">
<span class="material-symbols-outlined text-[20px]">view_kanban</span>
                Kanban
            </a>
<a class="flex items-center gap-3 text-on-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors font-label-md text-label-md hover:scale-[1.02] active:scale-[0.98]" href="#">
<span class="material-symbols-outlined text-[20px]">timeline</span>
                Timeline
            </a>
<a class="flex items-center gap-3 text-on-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors font-label-md text-label-md hover:scale-[1.02] active:scale-[0.98]" href="#">
<span class="material-symbols-outlined text-[20px]">error_med</span>
                Conflict Feed
            </a>
<a class="flex items-center gap-3 text-on-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors font-label-md text-label-md hover:scale-[1.02] active:scale-[0.98]" href="#">
<span class="material-symbols-outlined text-[20px]">code</span>
                GitHub
            </a>
</div>
<div class="mt-auto px-4 pt-4 border-t border-outline-variant/30 flex flex-col gap-1">
<a class="flex items-center gap-3 text-on-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors font-label-md text-label-md hover:scale-[1.02] active:scale-[0.98]" href="#">
<span class="material-symbols-outlined text-[20px]">settings</span>
                Settings
            </a>
<a class="flex items-center gap-3 text-on-surface-variant px-4 py-3 hover:bg-surface-container-high transition-colors font-label-md text-label-md hover:scale-[1.02] active:scale-[0.98]" href="#">
<span class="material-symbols-outlined text-[20px]">help</span>
                Support
            </a>
</div>
</nav>
<!-- TopNavBar (Mobile) -->
<header class="md:hidden sticky top-0 z-50 flex items-center justify-between px-margin-mobile w-full h-16 bg-surface/80 backdrop-blur-xl shadow-sm">
<h1 class="font-headline-lg-mobile text-headline-lg-mobile font-bold text-primary">Nexus</h1>
<div class="flex items-center gap-4 text-primary">
<span class="material-symbols-outlined text-[24px]">notifications</span>
<div class="w-8 h-8 rounded-full bg-surface-container-high overflow-hidden border border-outline-variant/30">
<img alt="User profile avatar" class="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCG4qOgvyI5C54xLZi5eBOKenKgt0Xa0EpRYM-1n5UaX9GNPqA393zczozPDeCTbK-8lh3uSi5Hw7KnKGIidPmJwRg5t52wJZcjUbQWo22QrdD6saDswmrMHhuiKtVK-rNRX2lv9MPopKUopssgiqWdnynSjlrX81U2wK0mB4djuY69dq6EshIW04yy0-dML69EYgZYCG178YJYdytdUWcr6f3CBa-EmrHwsUkFxrk_FzHw1-X1im5LRMf-JQSTL85hkyyM_RARWAJL"/>
</div>
</div>
</header>
<!-- Main Content Canvas -->
<main class="flex-1 md:ml-[240px] p-margin-mobile md:p-margin-desktop bg-background min-h-screen flex flex-col gap-gutter">
<!-- Header -->
<div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
<div>
<h2 class="font-headline-xl text-headline-xl text-on-surface">Leader Dashboard</h2>
<p class="font-body-md text-body-md text-on-surface-variant mt-2">Overview of project health and team dynamics.</p>
</div>
<div class="hidden md:flex items-center gap-4 text-on-surface-variant">
<button class="hover:scale-[1.02] transition-transform duration-200">
<span class="material-symbols-outlined text-[24px]">notifications</span>
</button>
<div class="w-10 h-10 rounded-full bg-surface-container-high overflow-hidden border border-outline-variant/30">
<img alt="User profile avatar" class="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB6TWYiguxgiGaeiizu6k5x82X939A1v8nD1Mh8JfigzxbP4KDWWHyQYnd4E4v-Uq50MngjuqSPERVooJbkHXDk9wLrg_trmJGhjNYqwS8dHWpZJmL_Orkt-D8LXHRvZfj7yFLRehLioS11F1EBPRR1KCPfgENnBberLnjILSkPPKtv7eHT8_1NYk8sITQjpboc8SHjzv_TgJu4urXccEnoFeGHOT_28zAdYaB53xgfVQTC3OdHMVp-QcERwGwpbrMxWOV6BhezF9Ke"/>
</div>
</div>
</div>
<!-- Row 1: Stat Cards (Bento Grid) -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter">
<!-- Overall Progress -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex items-center justify-between">
<div>
<p class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-2">Overall Progress</p>
<h3 class="font-headline-xl text-headline-xl text-on-surface">75%</h3>
</div>
<div class="relative w-16 h-16">
<svg class="w-full h-full transform -rotate-90" viewbox="0 0 36 36">
<path class="text-primary/10" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" stroke-width="4"></path>
<path class="text-primary transition-all duration-1000 ease-out" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" stroke-dasharray="75, 100" stroke-linecap="round" stroke-width="4"></path>
</svg>
</div>
</div>
<!-- Tasks Done -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-center">
<p class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-2">Tasks Done</p>
<div class="flex items-baseline gap-2">
<h3 class="font-headline-xl text-headline-xl text-on-surface">12</h3>
<span class="font-body-md text-body-md text-on-surface-variant">/ 20</span>
</div>
<div class="w-full bg-primary/10 h-2 rounded-full mt-4 overflow-hidden">
<div class="bg-primary h-full rounded-full" style="width: 60%;"></div>
</div>
</div>
<!-- Open Conflicts -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-[#fde68a] shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-center relative overflow-hidden group">
<div class="absolute inset-0 bg-[#fde68a]/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
<p class="font-label-md text-label-md text-[#d97706] uppercase tracking-wider mb-2 flex items-center gap-1">
<span class="material-symbols-outlined text-[16px]">warning</span>
                    Open Conflicts
                </p>
<h3 class="font-headline-xl text-headline-xl text-[#d97706]">3</h3>
</div>
<!-- Deadline Health -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-center">
<p class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-2">Deadline Health</p>
<div class="flex items-center gap-3 mt-1">
<div class="w-4 h-4 rounded-full bg-secondary-container flex items-center justify-center">
<div class="w-2 h-2 rounded-full bg-secondary"></div>
</div>
<h3 class="font-headline-lg text-headline-lg text-secondary">On Track</h3>
</div>
</div>
</div>
<!-- Row 2: Member Contribution Cards -->
<div class="flex flex-col gap-4">
<h3 class="font-headline-md text-headline-md text-on-surface">Team Contributions</h3>
<div class="flex overflow-x-auto hide-scrollbar gap-4 pb-4 -mx-margin-mobile px-margin-mobile md:mx-0 md:px-0">
<!-- Member 1 -->
<div class="min-w-[280px] bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-4 group">
<div class="flex items-center justify-between">
<div class="flex items-center gap-3">
<div class="relative">
<img alt="Alice Avatar" class="w-10 h-10 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAiU_z6sPGL_WHP06gfrW5TEtQSSly6CTtwHz3l4DDJ5xJo2E01NpSeQ_LT0j4o_8HC-catciJhgD8TPJpm5AEQ9ekA6l9ltchrRqdLrPGpJjxbFMw_6--yNhdRuiagZurDRGHaYTmH0BE4M_Q4QdqpWYT6Kad8b8rhDbZWksmp51g7CoK2Tn6ctdhj-D_dqh19c6nrXGg71lxsx_Ol5aBxJH0vdC6CBsE0_44se5Es38f5laFz4U9SMCKQLNRm8i7URiXoP5o30oH3"/>
<div class="absolute bottom-0 right-0 w-3 h-3 bg-secondary rounded-full border-2 border-surface-container-lowest"></div>
</div>
<div>
<h4 class="font-body-lg text-body-lg text-on-surface font-semibold">Alice Chen</h4>
<p class="font-label-md text-label-md text-on-surface-variant">Frontend Lead</p>
</div>
</div>
<button class="opacity-0 group-hover:opacity-100 transition-opacity bg-error-container text-on-error-container p-1.5 rounded-full hover:bg-error hover:text-on-error">
<span class="material-symbols-outlined text-[16px]">flag</span>
</button>
</div>
<div class="grid grid-cols-3 gap-2 text-center border-y border-outline-variant/30 py-3">
<div><p class="font-label-md text-label-md text-on-surface-variant">Tasks</p><p class="font-body-md text-body-md font-semibold">8</p></div>
<div><p class="font-label-md text-label-md text-on-surface-variant">Commits</p><p class="font-body-md text-body-md font-semibold">24</p></div>
<div><p class="font-label-md text-label-md text-on-surface-variant">PRs</p><p class="font-body-md text-body-md font-semibold">3</p></div>
</div>
<div>
<p class="font-label-md text-label-md text-on-surface-variant mb-1 text-right">35% Share</p>
<div class="w-full bg-primary/10 h-1.5 rounded-full overflow-hidden">
<div class="bg-primary h-full rounded-full" style="width: 35%;"></div>
</div>
</div>
</div>
<!-- Member 2 -->
<div class="min-w-[280px] bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-4 group">
<div class="flex items-center justify-between">
<div class="flex items-center gap-3">
<div class="relative">
<img alt="Bob Avatar" class="w-10 h-10 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAP4sOO_cKpwvqkawyJvVrchCfvlAlLd2bWwMgxLpDXLK6xpqH02z-kopFGr7hh2typ-gCaQ7E8V7HA3OATBZf0OQ-2wYUNDyrt2G0YDqkiIvS-Begi6OjYq_k-t0nc3gU_Cel4hkaDYC5wH91Vn9jyf012GqzwrNaecKrNY0vym13kkyRS9KqwjZDcx08u82GEpufHru9_250k5eDoQvNMTd-UwWp0v6cL5lC7PhwdDNihmw8r-H2K1bAb0JRctn_-vpeSMnIvqxcU"/>
<div class="absolute bottom-0 right-0 w-3 h-3 bg-secondary rounded-full border-2 border-surface-container-lowest"></div>
</div>
<div>
<h4 class="font-body-lg text-body-lg text-on-surface font-semibold">Bob Smith</h4>
<p class="font-label-md text-label-md text-on-surface-variant">Backend Dev</p>
</div>
</div>
<button class="opacity-0 group-hover:opacity-100 transition-opacity bg-error-container text-on-error-container p-1.5 rounded-full hover:bg-error hover:text-on-error">
<span class="material-symbols-outlined text-[16px]">flag</span>
</button>
</div>
<div class="grid grid-cols-3 gap-2 text-center border-y border-outline-variant/30 py-3">
<div><p class="font-label-md text-label-md text-on-surface-variant">Tasks</p><p class="font-body-md text-body-md font-semibold">5</p></div>
<div><p class="font-label-md text-label-md text-on-surface-variant">Commits</p><p class="font-body-md text-body-md font-semibold">18</p></div>
<div><p class="font-label-md text-label-md text-on-surface-variant">PRs</p><p class="font-body-md text-body-md font-semibold">2</p></div>
</div>
<div>
<p class="font-label-md text-label-md text-on-surface-variant mb-1 text-right">25% Share</p>
<div class="w-full bg-primary/10 h-1.5 rounded-full overflow-hidden">
<div class="bg-primary h-full rounded-full" style="width: 25%;"></div>
</div>
</div>
</div>
<!-- Member 3 -->
<div class="min-w-[280px] bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-4 group">
<div class="flex items-center justify-between">
<div class="flex items-center gap-3">
<div class="relative">
<img alt="Charlie Avatar" class="w-10 h-10 rounded-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB37muduiEZdYTLPde0pB950cQtYcA7CBtAo-jqu6Bz3XrvMj00xsKxWLPJzG24A0WcBwwDGC-1PsNYZXgkg8YN_RBX9q9Ii5corX6mE8410w8YEzHKjFx03Mv0DdJxe9fdLz_VYZtAB68KI3GmnrDSXwrcfYSO3aIi8kR6rR0niDteoe2_5VIkf0axBYBtEuxv3PDD2PYA57B6wgxue9qh5doQgr7xEpwqxmeT_kydYKQQcmjlqmZSBTV8x0lqXaQmgWYDD_TbQai9"/>
<div class="absolute bottom-0 right-0 w-3 h-3 bg-surface-variant rounded-full border-2 border-surface-container-lowest"></div>
</div>
<div>
<h4 class="font-body-lg text-body-lg text-on-surface font-semibold">Charlie Davis</h4>
<p class="font-label-md text-label-md text-on-surface-variant">UX Designer</p>
</div>
</div>
<button class="opacity-0 group-hover:opacity-100 transition-opacity bg-error-container text-on-error-container p-1.5 rounded-full hover:bg-error hover:text-on-error">
<span class="material-symbols-outlined text-[16px]">flag</span>
</button>
</div>
<div class="grid grid-cols-3 gap-2 text-center border-y border-outline-variant/30 py-3">
<div><p class="font-label-md text-label-md text-on-surface-variant">Tasks</p><p class="font-body-md text-body-md font-semibold">4</p></div>
<div><p class="font-label-md text-label-md text-on-surface-variant">Commits</p><p class="font-body-md text-body-md font-semibold">5</p></div>
<div><p class="font-label-md text-label-md text-on-surface-variant">PRs</p><p class="font-body-md text-body-md font-semibold">1</p></div>
</div>
<div>
<p class="font-label-md text-label-md text-on-surface-variant mb-1 text-right">15% Share</p>
<div class="w-full bg-primary/10 h-1.5 rounded-full overflow-hidden">
<div class="bg-primary h-full rounded-full" style="width: 15%;"></div>
</div>
</div>
</div>
</div>
</div>
<!-- Row 3 & 4 Grid -->
<div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
<!-- Activity Chart Placeholder -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col">
<div class="flex justify-between items-center mb-6">
<h3 class="font-headline-md text-headline-md text-on-surface">Activity</h3>
<div class="flex gap-2">
<span class="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant"><div class="w-2 h-2 rounded-full bg-primary"></div> Tasks</span>
<span class="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant"><div class="w-2 h-2 rounded-full bg-secondary-fixed"></div> Commits</span>
</div>
</div>
<!-- Mock Chart Area -->
<div class="flex-1 min-h-[200px] border-b border-l border-outline-variant/30 relative flex items-end px-2 pb-2">
<!-- Very rudimentary visual representation -->
<div class="w-full h-full absolute inset-0 flex items-end justify-between px-4 pb-0 opacity-50">
<div class="w-2 bg-primary rounded-t-sm h-[40%]"></div>
<div class="w-2 bg-primary rounded-t-sm h-[60%]"></div>
<div class="w-2 bg-primary rounded-t-sm h-[30%]"></div>
<div class="w-2 bg-primary rounded-t-sm h-[80%]"></div>
<div class="w-2 bg-primary rounded-t-sm h-[50%]"></div>
<div class="w-2 bg-primary rounded-t-sm h-[90%]"></div>
<div class="w-2 bg-primary rounded-t-sm h-[70%]"></div>
</div>
<svg class="absolute inset-0 w-full h-full" preserveaspectratio="none">
<polyline fill="none" points="0,150 50,100 100,120 150,60 200,90 250,40 300,70" stroke="#6ffbbe" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"></polyline>
</svg>
</div>
</div>
<!-- GitHub Commit Heatmap -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col">
<h3 class="font-headline-md text-headline-md text-on-surface mb-6">Commit Heatmap</h3>
<div class="flex-1 flex flex-col justify-center gap-2">
<!-- Row 1 -->
<div class="flex gap-1 justify-center">
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary/40"></div>
<div class="w-4 h-4 rounded-sm bg-primary/80"></div>
<div class="w-4 h-4 rounded-sm bg-primary"></div>
<div class="w-4 h-4 rounded-sm bg-primary/20"></div>
<div class="w-4 h-4 rounded-sm bg-primary/60"></div>
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary/90"></div>
</div>
<!-- Row 2 -->
<div class="flex gap-1 justify-center">
<div class="w-4 h-4 rounded-sm bg-primary/20"></div>
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary"></div>
<div class="w-4 h-4 rounded-sm bg-primary/50"></div>
<div class="w-4 h-4 rounded-sm bg-primary/30"></div>
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary/70"></div>
<div class="w-4 h-4 rounded-sm bg-primary/40"></div>
</div>
<!-- Row 3 -->
<div class="flex gap-1 justify-center">
<div class="w-4 h-4 rounded-sm bg-primary/60"></div>
<div class="w-4 h-4 rounded-sm bg-primary/80"></div>
<div class="w-4 h-4 rounded-sm bg-primary/20"></div>
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary/90"></div>
<div class="w-4 h-4 rounded-sm bg-primary/30"></div>
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary/50"></div>
</div>
<!-- Row 4 -->
<div class="flex gap-1 justify-center">
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary/20"></div>
<div class="w-4 h-4 rounded-sm bg-primary/40"></div>
<div class="w-4 h-4 rounded-sm bg-primary/70"></div>
<div class="w-4 h-4 rounded-sm bg-primary/10"></div>
<div class="w-4 h-4 rounded-sm bg-primary/50"></div>
<div class="w-4 h-4 rounded-sm bg-primary/80"></div>
<div class="w-4 h-4 rounded-sm bg-primary"></div>
</div>
</div>
<div class="mt-4 flex justify-end items-center gap-2 font-label-md text-label-md text-on-surface-variant">
<span class="">Less</span>
<div class="flex gap-1">
<div class="w-3 h-3 rounded-sm bg-primary/10"></div>
<div class="w-3 h-3 rounded-sm bg-primary/40"></div>
<div class="w-3 h-3 rounded-sm bg-primary/70"></div>
<div class="w-3 h-3 rounded-sm bg-primary"></div>
</div>
<span class="">More</span>
</div>
</div>
</div>
<!-- Row 5: AI Bottleneck Alert Feed -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-variant shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
<div class="flex justify-between items-center mb-6">
<h3 class="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
<span class="material-symbols-outlined text-primary">smart_toy</span>
                    AI Insights &amp; Alerts
                </h3>
<button class="px-4 py-2 bg-primary-container text-on-primary-container rounded-lg font-label-md text-label-md hover:scale-[1.02] transition-transform flex items-center gap-2">
<span class="material-symbols-outlined text-[16px]">analytics</span>
                    Run Analysis Now
                </button>
</div>
<div class="flex flex-col gap-4">
<!-- Alert Item 1 (High) -->
<div class="flex items-start gap-4 p-4 rounded-lg bg-error-container/30 border border-error-container">
<div class="px-2 py-1 bg-error text-on-error rounded text-[10px] font-bold tracking-wider uppercase mt-1">High</div>
<div class="flex-1">
<p class="font-body-md text-body-md text-on-surface">Significant merge conflict detected in \`src/components/Navigation.tsx\`. Alice and Bob have overlapping commits modifying state management.</p>
<p class="font-label-md text-label-md text-on-surface-variant mt-2">10 mins ago</p>
</div>
</div>
<!-- Alert Item 2 (Med) -->
<div class="flex items-start gap-4 p-4 rounded-lg bg-[#fff4e5] border border-[#fde68a]">
<div class="px-2 py-1 bg-[#fff4e5] text-[#d97706] rounded text-[10px] font-bold tracking-wider uppercase mt-1">Med</div>
<div class="flex-1">
<p class="font-body-md text-body-md text-on-surface">Task velocity for "Authentication Flow" is 20% slower than estimated. Potential bottleneck in backend API dependencies.</p>
<p class="font-label-md text-label-md text-on-surface-variant mt-2">2 hours ago</p>
</div>
</div>
<!-- Alert Item 3 (Low) -->
<div class="flex items-start gap-4 p-4 rounded-lg bg-surface-container-high border border-outline-variant/30">
<div class="px-2 py-1 bg-surface-variant text-on-surface-variant rounded text-[10px] font-bold tracking-wider uppercase mt-1">Low</div>
<div class="flex-1">
<p class="font-body-md text-body-md text-on-surface">Charlie has 3 PRs awaiting review for over 48 hours. Consider reassigning reviewers to clear backlog.</p>
<p class="font-label-md text-label-md text-on-surface-variant mt-2">Yesterday</p>
</div>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;