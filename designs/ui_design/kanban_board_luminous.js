const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Kanban Board</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "on-tertiary-fixed-variant": "#b45309",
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
                        "on-tertiary-fixed": "#d97706",
                        "error-container": "#ffdad6",
                        "tertiary-fixed": "#fff4e5",
                        "on-secondary-container": "#00714d",
                        "on-tertiary": "#ffffff",
                        "on-error": "#ffffff",
                        "secondary": "#006c49",
                        "on-secondary-fixed-variant": "#005236",
                        "on-background": "#191c1e",
                        "secondary-fixed-dim": "#4edea3",
                        "tertiary": "#d97706",
                        "primary": "#4648d4",
                        "on-primary-fixed": "#07006c",
                        "surface-variant": "#e0e3e5",
                        "tertiary-container": "#d97706",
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
                        "tertiary-fixed-dim": "#fcd34d",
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
        body { font-family: 'Sora', sans-serif; }
        .material-symbols-outlined { font-variation-settings: 'FILL' 0; }
        .fill-icon { font-variation-settings: 'FILL' 1; }
        
        /* Custom Scrollbar for Kanban Columns */
        .kanban-scroll::-webkit-scrollbar {
            width: 4px;
        }
        .kanban-scroll::-webkit-scrollbar-track {
            background: transparent;
        }
        .kanban-scroll::-webkit-scrollbar-thumb {
            background-color: #c7c4d7;
            border-radius: 20px;
        }
    </style>
</head>
<body class="bg-background text-on-surface min-h-screen flex flex-col md:flex-row overflow-hidden">
<!-- SideNavBar (Hidden on Mobile, Flex on MD+) -->
<nav class="hidden md:flex flex-col h-screen w-64 fixed left-0 top-0 bg-surface/80 backdrop-blur-xl border-r border-outline-variant shadow-sm p-4 z-50">
<div class="mb-8 px-4 flex flex-col gap-1">
<h1 class="font-headline-md text-headline-md font-bold text-primary">Nexus</h1>
<span class="font-label-md text-label-md text-on-surface-variant">Student Workspace</span>
</div>
<button class="mb-8 w-full bg-primary text-on-primary py-3 px-4 rounded-xl font-label-md text-label-md hover:scale-[1.02] active:scale-95 transition-all shadow-md">
            New Project
        </button>
<div class="flex flex-col gap-2 flex-grow">
<!-- Inactive -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md rounded-xl hover:bg-surface-container-low" href="#">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
                Dashboard
            </a>
<!-- Active -->
<a class="flex items-center gap-3 px-4 py-3 text-primary bg-primary/10 rounded-xl relative before:absolute before:left-0 before:w-1 before:h-6 before:bg-primary before:rounded-full font-label-md text-label-md" href="#">
<span class="material-symbols-outlined fill-icon" data-icon="assignment">assignment</span>
                Tasks
            </a>
<!-- Inactive -->
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md rounded-xl hover:bg-surface-container-low" href="#">
<span class="material-symbols-outlined" data-icon="code">code</span>
                GitHub
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md rounded-xl hover:bg-surface-container-low" href="#">
<span class="material-symbols-outlined" data-icon="warning">warning</span>
                Conflicts
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md rounded-xl hover:bg-surface-container-low" href="#">
<span class="material-symbols-outlined" data-icon="psychology">psychology</span>
                AI Insights
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md rounded-xl hover:bg-surface-container-low" href="#">
<span class="material-symbols-outlined" data-icon="groups">groups</span>
                Team
            </a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md rounded-xl hover:bg-surface-container-low" href="#">
<span class="material-symbols-outlined" data-icon="timeline">timeline</span>
                Timeline
            </a>
</div>
<div class="mt-auto pt-4 border-t border-outline-variant">
<div class="flex items-center gap-3 px-4 py-2">
<img alt="User Avatar" class="w-8 h-8 rounded-full object-cover" data-alt="A close-up portrait of a young professional in a brightly lit modern office setting, representing a user avatar. The image uses a clean, light-mode aesthetic with soft, natural lighting emphasizing approachability and a premium, corporate feel." src="https://lh3.googleusercontent.com/aida-public/AB6AXuALQT5PYg7qsHG5xoBaL_2ZZ1Lpm2sSA_iOtNPGKIfoLrkUP_dAheQjPu2JQS3oeKUb_OF5ZmLWRfaolkwVHkT6OgrY79FBTPUMRb4v15COOUG4i7JQG1i1D2XM3ge6HAuiftm_j5MZo7XbbxlYUk0Hu2whmgSPoiNRwYmMWnTNpjkUl9VmN_yr8M7yWUjIfyT67aygrAk0ACPqTnzGclKl4w7aLC-Ril5G1A6L24cEuBOlMYhrRYUBf6gsKhvYwTYsCKEHE7-UV1mf"/>
<div class="flex flex-col">
<span class="font-label-md text-label-md text-on-surface">Alex Mercer</span>
<span class="text-[10px] text-on-surface-variant font-body-md">alex@projectsync.io</span>
</div>
</div>
</div>
</nav>
<!-- TopNavBar (MD+) -->
<header class="hidden md:flex justify-between items-center px-8 h-16 fixed top-0 right-0 left-64 bg-surface/80 backdrop-blur-xl border-b border-outline-variant z-40">
<div class="flex-1 max-w-md">
<div class="relative flex items-center w-full h-10 rounded-full focus-within:shadow-sm bg-surface-container-low overflow-hidden">
<div class="grid place-items-center h-full w-12 text-on-surface-variant">
<span class="material-symbols-outlined text-sm" data-icon="search">search</span>
</div>
<input class="peer h-full w-full outline-none text-sm text-on-surface bg-transparent pr-2 font-body-md" id="search" placeholder="Search tasks, docs..." type="text"/>
</div>
</div>
<div class="flex items-center gap-4">
<button class="text-on-surface-variant hover:bg-surface-container-high rounded-full p-2 transition-all active:scale-90">
<span class="material-symbols-outlined" data-icon="notifications">notifications</span>
</button>
<button class="text-on-surface-variant hover:bg-surface-container-high rounded-full p-2 transition-all active:scale-90">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
</button>
</div>
</header>
<!-- Main Content Canvas -->
<main class="flex-1 flex flex-col md:ml-64 md:pt-16 h-screen w-full overflow-hidden bg-background">
<!-- Header -->
<div class="px-margin-desktop py-6 flex-shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
<div>
<h2 class="font-headline-xl text-headline-xl text-on-surface">Sprint Tasks</h2>
<p class="font-body-md text-body-md text-on-surface-variant mt-1">Week 4 - App Redesign</p>
</div>
<div class="flex items-center gap-3">
<div class="flex -space-x-2">
<img alt="Team member" class="w-8 h-8 rounded-full border-2 border-background object-cover" data-alt="A portrait of a confident male team member in a modern studio environment, softly lit to match a clean, premium light-mode corporate interface aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDa4AwSWrT2ju8s7stWhgG8q6iJEwURjFPlMiIGvpD874L_jbvZXO_ogq0WtrYk9pJtok67ARsjXm8RlkDdZzjUzdVimX2jmGseLRJCSVLRPKiGJ2PpPBZ7511cdvUX-OcXYTW8pKqWzDp5Xg_c7iOj9cCYJMR9yg4xQbR1dLFooX_veJ4FQZZe1A0rbVTIeux1ZSjVxVg1xEfVou9tIK97OzndZ6hM2jf2LwPRdjWj53rV7-wya33iVNlaCPeyqkGHNVfYXYTavopU"/>
<img alt="Team member" class="w-8 h-8 rounded-full border-2 border-background object-cover" data-alt="A smiling female professional in a bright, modern setting, captured with soft focus to suit a high-end, light-theme UI avatar display." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBGKkGYouwUds--mVyfVDBZCi2OjB75JhTImjLX39UFGW2nI8Eg3cBvoTHtMyqKdT5NptsuD8Bv_yXV7J2ci2DYLP-qqf4jvnFxjFCFxUK5USUYOyDl4QI_AphRVn6XRe9p8S6sGaAsbWGrUZBAek3Vn3FtPBzOeXw590dj84puOE-be0iPq1DJQNXleXVcsdT9xE72oy4b56fvw3GJTqwoWH0oXWkwbtIkZmWI_jI5pbUTqzPhWi3SQEdObH_EAa4uL7aLgyxTOAEj"/>
<div class="w-8 h-8 rounded-full border-2 border-background bg-surface-container-high flex items-center justify-center font-label-md text-[10px] text-on-surface-variant">+3</div>
</div>
<button class="bg-primary/10 text-primary px-4 py-2 rounded-lg font-label-md text-label-md hover:bg-primary/20 transition-colors flex items-center gap-2">
<span class="material-symbols-outlined text-sm" data-icon="filter_list">filter_list</span> Filter
                </button>
</div>
</div>
<!-- Kanban Board Container (Bento Style) -->
<div class="flex-1 overflow-x-auto overflow-y-hidden px-margin-mobile md:px-margin-desktop pb-8 snap-x snap-mandatory">
<div class="flex gap-gutter h-full min-w-max pb-4">
<!-- Column: To Do -->
<div class="w-80 flex flex-col bg-surface-container-low rounded-[20px] p-4 snap-center border border-outline-variant/30 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
<div class="flex justify-between items-center mb-4 px-2">
<div class="flex items-center gap-2">
<span class="w-2 h-2 rounded-full bg-outline"></span>
<h3 class="font-headline-md text-body-lg font-semibold text-on-surface">To Do</h3>
<span class="bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded-full font-label-md text-[10px]">4</span>
</div>
<button class="text-on-surface-variant hover:bg-surface-variant rounded-full p-1 transition-colors">
<span class="material-symbols-outlined text-sm" data-icon="more_horiz">more_horiz</span>
</button>
</div>
<button class="w-full mb-3 py-2 border-2 border-dashed border-outline-variant/50 rounded-xl text-on-surface-variant font-label-md text-label-md hover:border-primary/50 hover:text-primary transition-all flex items-center justify-center gap-1 bg-surface-bright/50">
<span class="material-symbols-outlined text-sm" data-icon="add">add</span> New Task
                    </button>
<div class="flex-1 overflow-y-auto kanban-scroll flex flex-col gap-3 pr-1">
<!-- Card 1 -->
<div class="bg-surface-bright p-4 rounded-xl border border-outline-variant/40 shadow-sm hover:shadow-md hover:border-outline-variant transition-all cursor-pointer group">
<div class="flex justify-between items-start mb-2">
<span class="bg-error-container text-on-error-container px-2 py-1 rounded-full font-label-md text-[10px]">High</span>
<span class="text-outline text-xs font-body-md group-hover:text-primary transition-colors">TSK-104</span>
</div>
<h4 class="font-body-lg text-body-md font-medium text-on-surface mb-3 line-clamp-2">Design System Documentation</h4>
<div class="mt-auto">
<div class="flex items-center gap-2 mb-3">
<span class="material-symbols-outlined text-outline text-xs" data-icon="segment">segment</span>
<span class="font-label-md text-[10px] text-outline">0/3 Subtasks</span>
</div>
<div class="flex justify-between items-center">
<img alt="Assignee" class="w-6 h-6 rounded-full object-cover" data-alt="Small circular avatar of a young man against a light background, clean corporate style." src="https://lh3.googleusercontent.com/aida-public/AB6AXuCn6C8zW0mhcS8YGoL3hLkWsDXgsq-snGKsz7CU8RQhHHpud5dov6F6OUF-XffDK0w0w61A4rosi6YBio1hWPWP6PHpAB2tZ7rX8MqXUwZQOk638ytQTDfsKl_-dnXEBqqHQp4c_dxc3uG_pxeNI82xx3-rZW0CO7zmyrFQtWSh1DEYPQIyXhX-w1XJfLp1qm4lqUfjBTVgNK6OnPagV2sxa51BdB80Dd7k3Sb1PyM5nWfMzUXFzb7UKVO1m1kXcyUBH8xNg0VtWLRj"/>
<span class="font-label-md text-[10px] text-outline bg-surface-container-low px-2 py-1 rounded-md">Oct 12</span>
</div>
</div>
</div>
<!-- Card 2 -->
<div class="bg-surface-bright p-4 rounded-xl border border-outline-variant/40 shadow-sm hover:shadow-md hover:border-outline-variant transition-all cursor-pointer group">
<div class="flex justify-between items-start mb-2">
<span class="bg-tertiary-fixed text-on-tertiary-fixed px-2 py-1 rounded-full font-label-md text-[10px]">Medium</span>
<span class="text-outline text-xs font-body-md group-hover:text-primary transition-colors">TSK-105</span>
</div>
<h4 class="font-body-lg text-body-md font-medium text-on-surface mb-3 line-clamp-2">Update User Onboarding Flow</h4>
<div class="mt-auto">
<div class="flex justify-between items-center">
<div class="flex -space-x-2">
<img alt="Assignee" class="w-6 h-6 rounded-full border border-surface-bright object-cover" data-alt="Small circular avatar of a woman, bright modern look." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBxVYTrwk0ii6wfA-RKDFz18_uyjrWMvAzAsWyDAifV1QE9-XLhr4TdKSz_Copm6D8R-0fj8MaE1gNssYekF7lmOmUE7tLYXgD0aGKf0k_WBC3Em6pzCucov0FKPy6cNU6QGUr0l-xXfO-Oi4GpdRrXu1BJr-DsJWEzHng3_sJ_K_KrSCAFcgmo92r8NIONQjHU_qtIUcZP8obG2Y3jp35fxHgguwJ4ldxMESfydhFO3ISzNQo9oR7aB3HNyiTFb9oNXo5MZme9KrfP"/>
<img alt="Assignee" class="w-6 h-6 rounded-full border border-surface-bright object-cover" data-alt="Small circular avatar of a professional, clean lighting." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBTtASFir3cTa3LeA8EQufwHGoAWqPkRA1FhyodDLqJZ7Gw96YiHcT64vlHtDSoPXMsoQ671Mh8YfUWSO7JlYUk1VuKUZx7OV_NExAPQCetVCmepo46ydTZNi6ekmO9m7YoE8BwNUIVTjztUUpuI0J1XG-HrCZ-4c_D8stKWX8gqTeLOKKjX_DYZY2eUNnEG8YyOGkpsukxi87zBg4Ab2xhyQ9xsl-K3fIXsSQofdjGRq-kRdLbMnPqPmT34fG6cpHj_GvcmpuuPfEd"/>
</div>
<span class="font-label-md text-[10px] text-outline bg-surface-container-low px-2 py-1 rounded-md">Oct 14</span>
</div>
</div>
</div>
</div>
</div>
<!-- Column: In Progress -->
<div class="w-80 flex flex-col bg-surface-container-low rounded-[20px] p-4 snap-center border border-outline-variant/30 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
<div class="flex justify-between items-center mb-4 px-2">
<div class="flex items-center gap-2">
<span class="w-2 h-2 rounded-full bg-primary"></span>
<h3 class="font-headline-md text-body-lg font-semibold text-on-surface">In Progress</h3>
<span class="bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded-full font-label-md text-[10px]">2</span>
</div>
<button class="text-on-surface-variant hover:bg-surface-variant rounded-full p-1 transition-colors">
<span class="material-symbols-outlined text-sm" data-icon="more_horiz">more_horiz</span>
</button>
</div>
<button class="w-full mb-3 py-2 border-2 border-dashed border-outline-variant/50 rounded-xl text-on-surface-variant font-label-md text-label-md hover:border-primary/50 hover:text-primary transition-all flex items-center justify-center gap-1 bg-surface-bright/50">
<span class="material-symbols-outlined text-sm" data-icon="add">add</span> New Task
                    </button>
<div class="flex-1 overflow-y-auto kanban-scroll flex flex-col gap-3 pr-1">
<!-- Card 3 -->
<div class="bg-surface-bright p-4 rounded-xl border-l-4 border-l-primary border-t border-r border-b border-outline-variant/40 shadow-sm hover:shadow-md transition-all cursor-pointer group">
<div class="flex justify-between items-start mb-2">
<span class="bg-error-container text-on-error-container px-2 py-1 rounded-full font-label-md text-[10px]">High</span>
<span class="text-outline text-xs font-body-md group-hover:text-primary transition-colors">TSK-098</span>
</div>
<h4 class="font-body-lg text-body-md font-medium text-on-surface mb-3 line-clamp-2">Implement Auth API Integration</h4>
<div class="mb-3">
<div class="flex justify-between font-label-md text-[10px] text-outline mb-1">
<span class="">Progress</span>
<span class="">65%</span>
</div>
<div class="w-full bg-surface-container h-1.5 rounded-full overflow-hidden">
<div class="bg-primary h-full rounded-full" style="width: 65%"></div>
</div>
</div>
<div class="mt-auto">
<div class="flex justify-between items-center">
<img alt="Assignee" class="w-6 h-6 rounded-full object-cover" data-alt="Small circular avatar, professional lighting." src="https://lh3.googleusercontent.com/aida-public/AB6AXuA2bNJKjWlaYseirBNHx0W7U-Q1kCmzP23v8kyhN5bZ265uJlLqqjAt0ezsKECkFKvXlxIDGOjsMmH4AzZUblefktSCvN4GS04fHYeSeNK5HdvAHk2sgO1NJvnPhPLo5SEaxvzTCN4ztT7VhLvq2ywIb_g3tjlmfQue1ASHndGsrbmHnwe3jDQJd34f1f7zmGdu4AUqT1MZjEMaQB3Tg6YNeVASjhDK0rY9oogfk4PrLY9Yc_San3NWrdoAZoHpm0vD72J0TEm-yd8j"/>
<span class="font-label-md text-[10px] text-primary bg-primary/10 px-2 py-1 rounded-md">Today</span>
</div>
</div>
</div>
</div>
</div>
<!-- Column: In Review -->
<div class="w-80 flex flex-col bg-surface-container-low rounded-[20px] p-4 snap-center border border-outline-variant/30 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
<div class="flex justify-between items-center mb-4 px-2">
<div class="flex items-center gap-2">
<span class="w-2 h-2 rounded-full bg-tertiary-fixed-dim"></span>
<h3 class="font-headline-md text-body-lg font-semibold text-on-surface">In Review</h3>
<span class="bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded-full font-label-md text-[10px]">1</span>
</div>
<button class="text-on-surface-variant hover:bg-surface-variant rounded-full p-1 transition-colors">
<span class="material-symbols-outlined text-sm" data-icon="more_horiz">more_horiz</span>
</button>
</div>
<button class="w-full mb-3 py-2 border-2 border-dashed border-outline-variant/50 rounded-xl text-on-surface-variant font-label-md text-label-md hover:border-primary/50 hover:text-primary transition-all flex items-center justify-center gap-1 bg-surface-bright/50">
<span class="material-symbols-outlined text-sm" data-icon="add">add</span> New Task
                    </button>
<div class="flex-1 overflow-y-auto kanban-scroll flex flex-col gap-3 pr-1">
<!-- Card 4 -->
<div class="bg-surface-bright p-4 rounded-xl border border-outline-variant/40 shadow-sm hover:shadow-md hover:border-outline-variant transition-all cursor-pointer group">
<div class="flex justify-between items-start mb-2">
<span class="bg-surface-container-highest text-on-surface-variant px-2 py-1 rounded-full font-label-md text-[10px]">Low</span>
<span class="text-outline text-xs font-body-md group-hover:text-primary transition-colors">TSK-085</span>
</div>
<h4 class="font-body-lg text-body-md font-medium text-on-surface mb-3 line-clamp-2">Update Favicon &amp; Meta Tags</h4>
<div class="mt-auto">
<div class="flex justify-between items-center">
<div class="flex items-center gap-1 bg-tertiary-fixed/30 text-tertiary-container px-2 py-1 rounded-md">
<span class="material-symbols-outlined text-[12px]" data-icon="visibility">visibility</span>
<span class="font-label-md text-[10px]">Review Req</span>
</div>
<img alt="Assignee" class="w-6 h-6 rounded-full object-cover grayscale opacity-70" data-alt="Small circular avatar, clean aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuAcOeQf_rMJfN87qcUkFip9uTW6x3TD8O_B-uIkSHxqCdnqa0G6lJojidTLf33zeJ4mhYmX47-btPjJnl1huh1ENGPJQ8jVqw9839GlCOuj-AkKebk3OfaFqiA3wmrKQuT1B68ymJBK0hPpYBVjY_V8tpbrDtElXaNgQIUiz3oL8fuzLBHem_dyCjYni3Dqx8iGYmk6jpHYXHXiMdrBZyYj9hbT7ad9_h2MSBd0jmsEcpcIezXYXzo5_uteAerwD5Im1ey743WWPKp0"/>
</div>
</div>
</div>
</div>
</div>
<!-- Column: Done -->
<div class="w-80 flex flex-col bg-surface-container-low/50 rounded-[20px] p-4 snap-center border border-outline-variant/20">
<div class="flex justify-between items-center mb-4 px-2">
<div class="flex items-center gap-2">
<span class="w-2 h-2 rounded-full bg-secondary-fixed-dim"></span>
<h3 class="font-headline-md text-body-lg font-semibold text-on-surface-variant">Done</h3>
<span class="bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded-full font-label-md text-[10px]">12</span>
</div>
<button class="text-on-surface-variant hover:bg-surface-variant rounded-full p-1 transition-colors">
<span class="material-symbols-outlined text-sm" data-icon="more_horiz">more_horiz</span>
</button>
</div>
<div class="flex-1 overflow-y-auto kanban-scroll flex flex-col gap-3 pr-1 opacity-80">
<!-- Card 5 -->
<div class="bg-surface-bright p-4 rounded-xl border border-outline-variant/20 shadow-sm cursor-pointer group">
<div class="flex justify-between items-start mb-2">
<span class="bg-secondary-container text-on-secondary-container px-2 py-1 rounded-full font-label-md text-[10px]">Done</span>
<span class="text-outline text-xs font-body-md line-through">TSK-070</span>
</div>
<h4 class="font-body-lg text-body-md font-medium text-on-surface-variant mb-3 line-clamp-2 line-through">Homepage Hero Redesign</h4>
</div>
</div>
</div>
</div>
</div>
</main>
<!-- BottomNavBar (Mobile Only) -->
<nav class="md:hidden fixed bottom-0 w-full bg-surface/90 backdrop-blur-xl border-t border-outline-variant/20 flex justify-around items-center h-16 pb-safe z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
<a class="flex flex-col items-center gap-1 p-2 text-on-surface-variant hover:text-primary transition-colors" href="#">
<span class="material-symbols-outlined text-xl" data-icon="dashboard">dashboard</span>
<span class="font-label-md text-[10px]">Dashboard</span>
</a>
<a class="flex flex-col items-center gap-1 p-2 text-primary" href="#">
<span class="material-symbols-outlined text-xl fill-icon" data-icon="assignment">assignment</span>
<span class="font-label-md text-[10px]">Tasks</span>
</a>
<div class="relative -top-5">
<button class="bg-primary text-on-primary w-12 h-12 rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all">
<span class="material-symbols-outlined" data-icon="add">add</span>
</button>
</div>
<a class="flex flex-col items-center gap-1 p-2 text-on-surface-variant hover:text-primary transition-colors" href="#">
<span class="material-symbols-outlined text-xl" data-icon="groups">groups</span>
<span class="font-label-md text-[10px]">Team</span>
</a>
<a class="flex flex-col items-center gap-1 p-2 text-on-surface-variant hover:text-primary transition-colors" href="#">
<span class="material-symbols-outlined text-xl" data-icon="settings">settings</span>
<span class="font-label-md text-[10px]">Settings</span>
</a>
</nav>
</body></html>`;
export default html;