const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>GitHub Activity - Nexus</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
      tailwind.config = {
        darkMode: "class",
        theme: {
          extend: {
            "colors": {
                    "outline-variant": "#c7c4d7",
                    "tertiary-fixed-dim": "#fde68a",
                    "on-surface": "#191c1e",
                    "on-secondary-fixed": "#002113",
                    "inverse-primary": "#c0c1ff",
                    "surface-container-lowest": "#ffffff",
                    "on-tertiary-fixed-variant": "#92400e",
                    "secondary-fixed-dim": "#4edea3",
                    "on-tertiary-fixed": "#78350f",
                    "on-tertiary-container": "#92400e",
                    "on-secondary": "#ffffff",
                    "surface-container": "#eceef0",
                    "secondary": "#006c49",
                    "outline": "#767586",
                    "primary-fixed": "#e1e0ff",
                    "surface-dim": "#d8dadc",
                    "on-primary-fixed-variant": "#2f2ebe",
                    "surface-variant": "#e0e3e5",
                    "on-background": "#191c1e",
                    "tertiary": "#d97706",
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
                    "tertiary-fixed": "#fff4e5",
                    "surface-bright": "#f7f9fb",
                    "inverse-on-surface": "#eff1f3",
                    "primary-fixed-dim": "#c0c1ff",
                    "tertiary-container": "#fef3c7",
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
                    "headline-lg-mobile": [
                            "Sora"
                    ],
                    "headline-xl": [
                            "Sora"
                    ],
                    "headline-md": [
                            "Sora"
                    ],
                    "body-lg": [
                            "Sora"
                    ],
                    "headline-lg": [
                            "Sora"
                    ],
                    "label-md": [
                            "Sora"
                    ],
                    "body-md": [
                            "Sora"
                    ]
            },
            "fontSize": {
                    "headline-lg-mobile": [
                            "20px",
                            {
                                    "lineHeight": "1.3",
                                    "fontWeight": "600"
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
                    "headline-md": [
                            "20px",
                            {
                                    "lineHeight": "1.4",
                                    "fontWeight": "600"
                            }
                    ],
                    "body-lg": [
                            "16px",
                            {
                                    "lineHeight": "1.6",
                                    "fontWeight": "400"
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
                    ],
                    "body-md": [
                            "14px",
                            {
                                    "lineHeight": "1.5",
                                    "fontWeight": "400"
                            }
                    ]
            }
    },
        },
      }
    </script>
<style>
        body {
            background-color: #F8FAFC;
        }
    </style>
</head>
<body class="bg-background text-on-surface font-body-md antialiased h-screen overflow-hidden flex">
<!-- SideNavBar -->
<aside class="h-screen w-64 fixed left-0 top-0 border-r border-outline-variant/30 bg-surface-container-lowest/80 dark:bg-inverse-surface/80 backdrop-blur-xl shadow-sm z-50 flex flex-col hidden md:flex">
<div class="flex flex-col h-full py-6">
<!-- Header -->
<div class="px-6 mb-8 flex items-center gap-4">
<div class="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center text-on-primary-container font-headline-md font-bold">N</div>
<div>
<h1 class="font-headline-md text-headline-md font-bold text-on-surface dark:text-inverse-on-surface">Nexus</h1>
<p class="font-label-md text-label-md text-on-surface-variant">Work smarter</p>
</div>
</div>
<!-- Navigation -->
<nav class="flex-1 flex flex-col gap-1 px-2">
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
<span class="font-body-md text-body-md">Dashboard</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="add_box">add_box</span>
<span class="font-body-md text-body-md">New Project</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="person_add">person_add</span>
<span class="font-body-md text-body-md">Join Project</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="history">history</span>
<span class="font-body-md text-body-md">Recent</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="calendar_month">calendar_month</span>
<span class="font-body-md text-body-md">Calendar</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="task_alt">task_alt</span>
<span class="font-body-md text-body-md">Tasks</span>
</a>
<!-- Active Item for GitHub Activity - Mapping to AI Analytics conceptually as a data dashboard -->
<a class="bg-primary-fixed-dim/20 text-primary border-l-4 border-primary px-4 py-3 flex items-center gap-3 transition-all rounded-r-lg" href="#">
<span class="material-symbols-outlined" data-icon="query_stats" data-weight="fill" style="font-variation-settings: 'FILL' 1;">query_stats</span>
<span class="font-body-md text-body-md font-bold">AI Analytics</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="group">group</span>
<span class="font-body-md text-body-md">Team</span>
</a>
<a class="text-on-surface-variant hover:text-primary px-4 py-3 flex items-center gap-3 transition-all hover:bg-surface-container-high dark:hover:bg-surface-variant/10 hover:scale-[1.02] rounded-lg" href="#">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
<span class="font-body-md text-body-md">Settings</span>
</a>
</nav>
<!-- Footer CTA -->
<div class="px-6 mt-auto">
<button class="w-full bg-primary text-on-primary font-body-md text-body-md py-3 rounded-xl hover:scale-[1.02] transition-transform shadow-sm">
                    Upgrade to Pro
                </button>
</div>
</div>
</aside>
<!-- Main Content Area -->
<main class="flex-1 md:ml-64 relative flex flex-col h-screen overflow-hidden">
<!-- TopNavBar -->
<header class="fixed top-0 right-0 w-full md:w-[calc(100%-16rem)] z-40 bg-surface/60 dark:bg-background/60 backdrop-blur-md flex justify-between items-center px-margin-mobile md:px-margin-desktop py-4 bg-transparent transition-all duration-200">
<div class="flex items-center gap-4">
<h2 class="font-headline-md text-headline-md font-bold text-on-surface dark:text-inverse-on-surface">Dashboard</h2>
</div>
<div class="flex items-center gap-6">
<!-- Search -->
<div class="hidden md:flex relative items-center">
<span class="material-symbols-outlined absolute left-3 text-on-surface-variant" data-icon="search">search</span>
<input class="pl-10 pr-4 py-2 rounded-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary text-body-md w-64 transition-all" placeholder="Search repositories..." type="text"/>
</div>
<!-- Actions -->
<button class="text-on-surface-variant hover:text-primary transition-colors relative">
<span class="material-symbols-outlined" data-icon="notifications">notifications</span>
<span class="absolute top-0 right-0 w-2 h-2 bg-error rounded-full"></span>
</button>
<div class="w-10 h-10 rounded-full overflow-hidden border-2 border-surface-container-high cursor-pointer hover:border-primary transition-colors">
<img alt="User Profile" class="w-full h-full object-cover" data-alt="A professional headshot of a young woman with a slight smile, against a neutral blurred background. High-key lighting, modern corporate style." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBgUZKgNC_gcC3ZhkkuykmuFfmy1Ym20HZgdKLqgJIz0aw4w03JMFpJloMOF0Ebe56wZ_EEm6RK8vKvSVQY49TyBwRzpdnLscBwhfmdjiGgHQiu0BB7n5VJioj1T3U_MTPqAmPgT9MaNsgjFPPINL2sBt2K07Q1WrUQx-5HqSZQDdAN1-wknOr60X_47dQuHxd6i-k0fWFL3B9dDj61pOLUvKQXS51AzGkG3OewErzH-f5xB8eTEyKgxBp36jBqmKPMFczZKCiNr3y0"/>
</div>
</div>
</header>
<!-- Scrollable Canvas -->
<div class="flex-1 overflow-y-auto pt-24 px-margin-mobile md:px-margin-desktop pb-24">
<div class="max-w-[1200px] mx-auto w-full flex flex-col gap-gutter">
<!-- Header Section -->
<div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
<div>
<h1 class="font-headline-xl text-headline-xl text-on-surface">GitHub Activity</h1>
<p class="font-body-lg text-body-lg text-on-surface-variant mt-2">Live stream of engineering velocity across repositories.</p>
</div>
<div class="flex gap-3">
<button class="px-4 py-2 bg-surface-container-high text-on-surface font-body-md text-body-md rounded-lg flex items-center gap-2 hover:bg-surface-variant transition-colors">
<span class="material-symbols-outlined text-lg" data-icon="filter_list">filter_list</span>
                            Filter
                        </button>
<button class="px-4 py-2 bg-primary text-on-primary font-body-md text-body-md rounded-lg flex items-center gap-2 hover:scale-[1.02] transition-transform shadow-sm">
<span class="material-symbols-outlined text-lg" data-icon="sync">sync</span>
                            Refresh
                        </button>
</div>
</div>
<!-- Bento Grid Layout -->
<div class="grid grid-cols-1 md:grid-cols-12 gap-gutter">
<!-- Left Column: Activity Stream (Spans 8 columns) -->
<div class="md:col-span-8 flex flex-col gap-gutter">
<!-- Main Stream Card -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-container-high shadow-[0px_4px_20px_rgba(0,0,0,0.03)] flex flex-col h-[600px]">
<div class="flex justify-between items-center mb-6">
<h3 class="font-headline-md text-headline-md text-on-surface">Live Feed</h3>
<div class="flex items-center gap-2">
<span class="w-2 h-2 rounded-full bg-secondary-fixed-dim animate-pulse"></span>
<span class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Syncing</span>
</div>
</div>
<!-- Feed Container -->
<div class="flex-1 overflow-y-auto pr-2 flex flex-col gap-6">
<!-- Feed Item: Push -->
<div class="flex gap-4 relative">
<div class="absolute left-5 top-10 bottom-[-24px] w-[2px] bg-surface-container-high z-0"></div>
<div class="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center z-10 shrink-0">
<span class="material-symbols-outlined text-primary" data-icon="commit">commit</span>
</div>
<div class="flex-1 bg-surface rounded-lg p-4 border border-surface-container">
<div class="flex justify-between items-start mb-2">
<div class="flex items-center gap-2">
<img alt="Avatar" class="w-6 h-6 rounded-full" data-alt="Small circular avatar of a man with glasses. High contrast, modern lighting." src="https://lh3.googleusercontent.com/aida-public/AB6AXuAvwKkZEP3_YXbUFtnVvY4rAyrxaOYv0doOdubvXuVRtBn_slFKVCtgBH14vLgy7SmbZtGjHw56szQLjS5dEElFyqgvrzIx6YJgzLu-DzO-GQm572iOCRSAKykYHPnX2I8mvT-NjcA5TdKA9N376RukT-JfbK6XJuR_7NcP6_Eootafl6AnwofnSkQa2x_nA4GP5vE9gujEMFmh9k_RL4r9_DeNT2v-Fce4V565sPtMjcFRESrGY3TfNGFk09p3T7keeH-uhRrlNylp"/>
<span class="font-body-md text-body-md font-bold text-on-surface">alex-dev</span>
<span class="font-body-md text-body-md text-on-surface-variant">pushed to</span>
<span class="font-label-md text-label-md bg-surface-container-high px-2 py-1 rounded text-on-surface">main</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant">2m ago</span>
</div>
<div class="text-body-md font-body-md text-on-surface mb-3">
                                            feat(auth): implement oauth2 callback handling
                                        </div>
<div class="flex items-center gap-2 font-label-md text-label-md text-on-surface-variant">
<span class="material-symbols-outlined text-sm" data-icon="folder">folder</span>
                                            projectsync-backend
                                            <span class="mx-2">•</span>
<span class="text-primary hover:underline cursor-pointer">a7f8b9c</span>
</div>
</div>
</div>
<!-- Feed Item: PR -->
<div class="flex gap-4 relative">
<div class="absolute left-5 top-10 bottom-[-24px] w-[2px] bg-surface-container-high z-0"></div>
<div class="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center z-10 shrink-0">
<span class="material-symbols-outlined text-secondary" data-icon="call_merge">call_merge</span>
</div>
<div class="flex-1 bg-surface rounded-lg p-4 border border-surface-container">
<div class="flex justify-between items-start mb-2">
<div class="flex items-center gap-2">
<img alt="Avatar" class="w-6 h-6 rounded-full" data-alt="Small circular avatar of a smiling woman. Bright, clean aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDTNVb14jc2Pe4GYJ-PF6FPRu2kyKVoAIt-duh0LMr_WWPILvJoKI7UtVeGWXEgMxFFd6MggBMDIy_9Icp2NUblucwEO_jaPyxlrrCIi0pvu4_gI0vwIW0VFyAW6W3z5zJBmb6c2xQ9vA_V8GBiUPzkc9ZKuCQd_2tV73hhhe_Ua4CEqQpy6OuTHQ-2w2zuAJMiGHRP9JETxZ3lm_QHPHFBsYvIdCS8xYT9b38gyi1_X46s_1AUoO1JmZ7CJMxwebKKuspgJFj7HNNs"/>
<span class="font-body-md text-body-md font-bold text-on-surface">sarah-ui</span>
<span class="font-body-md text-body-md text-on-surface-variant">opened pull request</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant">15m ago</span>
</div>
<div class="text-body-md font-body-md text-on-surface font-bold mb-1 hover:text-primary cursor-pointer transition-colors">
                                            Update Glassmorphism UI tokens
                                        </div>
<div class="text-body-md font-body-md text-on-surface-variant mb-3 line-clamp-2">
                                            Refactored the core design system tokens to better align with the new Luminous Precision guidelines. Added soft shadows and blur utilities.
                                        </div>
<div class="flex items-center gap-3">
<span class="font-label-md text-label-md bg-secondary-fixed-dim/20 text-on-secondary-container px-2 py-1 rounded-full flex items-center gap-1">
<span class="material-symbols-outlined text-xs" data-icon="check_circle">check_circle</span> Open
                                            </span>
<div class="flex items-center gap-2 font-label-md text-label-md text-on-surface-variant">
<span class="material-symbols-outlined text-sm" data-icon="folder">folder</span>
                                                projectsync-web
                                            </div>
</div>
</div>
</div>
<!-- Feed Item: Review -->
<div class="flex gap-4 relative">
<div class="absolute left-5 top-10 bottom-[-24px] w-[2px] bg-surface-container-high z-0"></div>
<div class="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center z-10 shrink-0">
<span class="material-symbols-outlined text-tertiary" data-icon="rate_review">rate_review</span>
</div>
<div class="flex-1 bg-surface rounded-lg p-4 border border-surface-container">
<div class="flex justify-between items-start mb-2">
<div class="flex items-center gap-2">
<img alt="Avatar" class="w-6 h-6 rounded-full" data-alt="Small circular avatar of a man with a slight beard. Clean background, sharp focus." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDAC7tqMR_zUdFa848yF9hvcEacyZfnNKWy07qcxZ41CPcb53atUdgqohG1IZzf5xkt17DZ1K4vJ6sRzP0qEpqBKYFX-w3kTIswQ78hfFD5_7B7-wquAn1nrSl2Z6VuVCVadLeFGjCwx0U_WcWcxEasWuSItL-wbGAx53-3BO5hW1odnNzC-TRO_GaxJ5dRQLW3M4BUOFgMTfJ4uupvAMQGWA3q-zP4oUARiRhrieoXIY32eFbMBCtVl-ixQ7Ngx7yrWzQiGJcTNxgN"/>
<span class="font-body-md text-body-md font-bold text-on-surface">david-ops</span>
<span class="font-body-md text-body-md text-on-surface-variant">reviewed</span>
<span class="font-body-md text-body-md text-on-surface font-semibold">PR #42</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant">1h ago</span>
</div>
<div class="bg-surface-container-lowest p-3 rounded border border-surface-container-high text-body-md font-body-md text-on-surface italic">
                                            "Looks solid. Just left a minor comment on the retry logic in the API service. Otherwise, good to merge."
                                        </div>
</div>
</div>
<!-- Feed Item: Issue -->
<div class="flex gap-4 relative">
<div class="w-10 h-10 rounded-full bg-error-container flex items-center justify-center z-10 shrink-0">
<span class="material-symbols-outlined text-on-error-container" data-icon="error">error</span>
</div>
<div class="flex-1 bg-surface rounded-lg p-4 border border-surface-container">
<div class="flex justify-between items-start mb-2">
<div class="flex items-center gap-2">
<img alt="Avatar" class="w-6 h-6 rounded-full" data-alt="Small circular avatar of a woman with short hair. Bright, clear lighting." src="https://lh3.googleusercontent.com/aida-public/AB6AXuD86er9y55YVUNaQr555XIbl4iC4aI2HYVNZ7-J59e4k-QPsHobAY2_c4RuI_PFHuMqLfYz_8eVjzzul2aLQzic9IJEfxd0pfYKlZAcFKjat39ZoQOJZ_0FC---n5OiR0KfMXU_4C21T2EtGDWwnJXCTowUSLbYeCZGct118SNQlZRzQk5DrowsWvoi3TeWUPTqFwh2xPfmxrJgAEIEKTR2NjVDLu8Ndk-gohvCqhjyfQYqLiy12VyWqSMFLE5uMhiDZq6wfLWiMN7a"/>
<span class="font-body-md text-body-md font-bold text-on-surface">emily-qa</span>
<span class="font-body-md text-body-md text-on-surface-variant">opened issue</span>
</div>
<span class="font-label-md text-label-md text-on-surface-variant">3h ago</span>
</div>
<div class="text-body-md font-body-md text-on-surface font-bold mb-1 hover:text-primary cursor-pointer transition-colors">
                                            Sidebar navigation fails on mobile landscape
                                        </div>
<div class="flex items-center gap-3 mt-2">
<span class="font-label-md text-label-md bg-error-container text-on-error-container px-2 py-1 rounded-full border border-error/20">
                                                Bug
                                            </span>
<span class="font-label-md text-label-md bg-surface-container-high text-on-surface-variant px-2 py-1 rounded-full border border-outline-variant/50">
                                                High Priority
                                            </span>
</div>
</div>
</div>
</div>
</div>
</div>
<!-- Right Column: Stats & Repos (Spans 4 columns) -->
<div class="md:col-span-4 flex flex-col gap-gutter">
<!-- Quick Stats Bento -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-container-high shadow-[0px_4px_20px_rgba(0,0,0,0.03)] grid grid-cols-2 gap-4">
<div class="flex flex-col gap-1">
<span class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Commits Today</span>
<div class="flex items-baseline gap-2">
<span class="font-headline-xl text-headline-xl text-on-surface">142</span>
<span class="font-label-md text-label-md text-secondary flex items-center">
<span class="material-symbols-outlined text-sm" data-icon="trending_up">trending_up</span> 12%
                                    </span>
</div>
</div>
<div class="flex flex-col gap-1">
<span class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Open PRs</span>
<div class="flex items-baseline gap-2">
<span class="font-headline-xl text-headline-xl text-on-surface">28</span>
</div>
</div>
<div class="col-span-2 mt-2">
<span class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider block mb-2">Build Success Rate</span>
<div class="w-full bg-surface-container-high rounded-full h-2 mb-1">
<div class="bg-secondary h-2 rounded-full" style="width: 94%"></div>
</div>
<div class="flex justify-between font-label-md text-label-md text-on-surface-variant">
<span class="">94%</span>
<span class="">Target: 95%</span>
</div>
</div>
</div>
<!-- Active Repositories Bento -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding border border-surface-container-high shadow-[0px_4px_20px_rgba(0,0,0,0.03)] flex-1">
<h3 class="font-headline-md text-headline-md text-on-surface mb-4">Active Repositories</h3>
<div class="flex flex-col gap-4">
<!-- Repo Item -->
<div class="flex items-center justify-between p-3 rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer border border-transparent hover:border-surface-container-high">
<div class="flex items-center gap-3">
<div class="w-8 h-8 rounded bg-primary-fixed/30 flex items-center justify-center text-primary">
<span class="material-symbols-outlined text-sm" data-icon="book">book</span>
</div>
<div>
<div class="font-body-md text-body-md font-bold text-on-surface">projectsync-web</div>
<div class="font-label-md text-label-md text-on-surface-variant">Updated 2m ago</div>
</div>
</div>
<span class="material-symbols-outlined text-on-surface-variant text-sm" data-icon="chevron_right">chevron_right</span>
</div>
<!-- Repo Item -->
<div class="flex items-center justify-between p-3 rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer border border-transparent hover:border-surface-container-high">
<div class="flex items-center gap-3">
<div class="w-8 h-8 rounded bg-primary-fixed/30 flex items-center justify-center text-primary">
<span class="material-symbols-outlined text-sm" data-icon="data_object">data_object</span>
</div>
<div>
<div class="font-body-md text-body-md font-bold text-on-surface">projectsync-api</div>
<div class="font-label-md text-label-md text-on-surface-variant">Updated 1h ago</div>
</div>
</div>
<span class="material-symbols-outlined text-on-surface-variant text-sm" data-icon="chevron_right">chevron_right</span>
</div>
<!-- Repo Item -->
<div class="flex items-center justify-between p-3 rounded-lg hover:bg-surface-container-low transition-colors cursor-pointer border border-transparent hover:border-surface-container-high">
<div class="flex items-center gap-3">
<div class="w-8 h-8 rounded bg-primary-fixed/30 flex items-center justify-center text-primary">
<span class="material-symbols-outlined text-sm" data-icon="design_services">design_services</span>
</div>
<div>
<div class="font-body-md text-body-md font-bold text-on-surface">design-system</div>
<div class="font-label-md text-label-md text-on-surface-variant">Updated 3h ago</div>
</div>
</div>
<span class="material-symbols-outlined text-on-surface-variant text-sm" data-icon="chevron_right">chevron_right</span>
</div>
</div>
<button class="w-full mt-4 py-2 border border-outline-variant text-primary font-label-md text-label-md rounded-lg hover:bg-primary-fixed/10 transition-colors">
                                View All Repositories
                            </button>
</div>
</div>
</div>
</div>
</div>
</main>
</body></html>`;
export default html;