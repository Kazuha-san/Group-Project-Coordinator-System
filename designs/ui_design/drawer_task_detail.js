const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Task Expanded</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600&amp;display=swap" rel="stylesheet"/>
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
                    "headline-md": [
                            "Sora"
                    ],
                    "body-md": [
                            "Sora"
                    ],
                    "headline-xl": [
                            "Sora"
                    ],
                    "headline-lg-mobile": [
                            "Sora"
                    ],
                    "headline-lg": [
                            "Sora"
                    ],
                    "body-lg": [
                            "Sora"
                    ],
                    "label-md": [
                            "Sora"
                    ]
            },
            "fontSize": {
                    "headline-md": [
                            "20px",
                            {
                                    "lineHeight": "1.4",
                                    "fontWeight": "600"
                            }
                    ],
                    "body-md": [
                            "14px",
                            {
                                    "lineHeight": "1.5",
                                    "fontWeight": "400"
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
                    "headline-lg-mobile": [
                            "20px",
                            {
                                    "lineHeight": "1.3",
                                    "fontWeight": "600"
                            }
                    ],
                    "headline-lg": [
                            "24px",
                            {
                                    "lineHeight": "1.3",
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
                    "label-md": [
                            "12px",
                            {
                                    "lineHeight": "1",
                                    "letterSpacing": "0.05em",
                                    "fontWeight": "600"
                            }
                    ]
            }
        },
        },
      }
    </script>
<style>
        .material-symbols-outlined {
          font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
        }
        .bento-card {
            background-color: #ffffff;
            border: 1px solid #F1F5F9;
            box-shadow: 0px 4px 20px rgba(0,0,0,0.03);
            border-radius: 0.75rem;
            padding: 24px;
        }
    </style>
</head>
<body class="bg-background text-on-background font-body-md h-screen overflow-hidden flex font-body-md text-body-md">
<!-- Mock Main Content Area (Kanban Board Background) -->
<div class="flex-1 p-gutter relative overflow-hidden bg-surface-container-low hidden md:block">
<!-- Simulated Kanban Columns -->
<div class="grid grid-cols-4 gap-gutter h-full opacity-50 blur-[2px] transition-all duration-300">
<div class="bg-surface rounded-xl p-4 flex flex-col gap-4">
<h3 class="font-headline-md text-headline-md text-on-surface">To Do</h3>
<div class="bento-card h-24"></div>
<div class="bento-card h-32"></div>
</div>
<div class="bg-surface rounded-xl p-4 flex flex-col gap-4">
<h3 class="font-headline-md text-headline-md text-on-surface">In Progress</h3>
<div class="bento-card h-40 border-primary border-2"></div>
</div>
<div class="bg-surface rounded-xl p-4 flex flex-col gap-4">
<h3 class="font-headline-md text-headline-md text-on-surface">Review</h3>
<div class="bento-card h-24"></div>
</div>
<div class="bg-surface rounded-xl p-4 flex flex-col gap-4">
<h3 class="font-headline-md text-headline-md text-on-surface">Done</h3>
<div class="bento-card h-20"></div>
<div class="bento-card h-24"></div>
</div>
</div>
<!-- Overlay for Drawer -->
<div class="absolute inset-0 bg-inverse-surface/10 backdrop-blur-sm z-40 transition-opacity"></div>
</div>
<!-- Task Expanded Drawer -->
<aside class="fixed inset-y-0 right-0 w-full md:w-[380px] bg-surface/95 backdrop-blur-xl border-l border-outline-variant/30 shadow-[0px_10px_30px_rgba(0,0,0,0.08)] z-50 flex flex-col transform transition-transform duration-300 ease-out translate-x-0">
<!-- Drawer Header -->
<header class="flex items-start justify-between p-6 border-b border-outline-variant/20">
<div class="flex-1">
<div class="flex items-center gap-2 mb-3">
<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container/30 text-on-secondary-container font-label-md text-label-md cursor-pointer hover:bg-secondary-container/50 transition-colors">
<span class="w-2 h-2 rounded-full bg-secondary"></span>
                        In Progress
                        <span class="material-symbols-outlined text-[14px]">expand_more</span>
</span>
<span class="text-on-surface-variant font-label-md text-label-md">NEX-104</span>
</div>
<h2 class="font-headline-lg text-headline-lg text-on-surface pr-4">Integrate Machine Learning Models for Predictive Analytics</h2>
</div>
<button class="text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high p-2 rounded-full transition-colors flex-shrink-0">
<span class="material-symbols-outlined">close</span>
</button>
</header>
<!-- Drawer Content -->
<div class="flex-1 overflow-y-auto p-6 space-y-8">
<!-- Metadata Grid -->
<div class="space-y-5">
<!-- Assignee Row -->
<div class="flex items-center gap-4">
<div class="w-24 text-on-surface-variant font-label-md text-label-md flex items-center gap-2">
<span class="material-symbols-outlined text-[18px]">person</span>
                        Assignee
                    </div>
<div class="flex items-center gap-3 cursor-pointer hover:bg-surface-container-high p-1.5 -ml-1.5 rounded-lg transition-colors flex-1">
<img alt="Avatar" class="w-8 h-8 rounded-full object-cover border border-outline-variant/30" data-alt="A professional headshot of a confident woman in a modern office setting. She is wearing a dark blazer over a light blouse. The lighting is bright and clean, reflecting a professional and approachable mood. The background is slightly blurred but suggests a contemporary corporate environment with glass walls and plants." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDa-s1gljtXeEn9rBucu3NigO51mpeJjXAalCxKI31Zd9hUUHP2C8wZkG_azeXXgwevoDDPQAMG2UZAiJcgM-MNNA61ajn2T1C7SKq3K_NiAMHb0_xJxEFl_3hJdGzXvY2WurZhiGAY1NXs7UYPUijVynDmeSb0a1Gv4rgJYW2-eIPKT03lVIDOAjTKbhw-_eHZluY1MZEYmDerFVYsFVV5zRWlA5IbGGBNCEC8NxSdm8oOu8Gi4lGQhAMmmjvnoOs4qHxJet-nT8mk"/>
<div>
<p class="font-body-md text-body-md text-on-surface font-semibold">Sarah Jenkins</p>
<p class="font-label-md text-label-md text-on-surface-variant">Lead Data Scientist</p>
</div>
</div>
</div>
<!-- Due Date Row -->
<div class="flex items-center gap-4">
<div class="w-24 text-on-surface-variant font-label-md text-label-md flex items-center gap-2">
<span class="material-symbols-outlined text-[18px]">calendar_today</span>
                        Due Date
                    </div>
<div class="flex items-center gap-3 flex-1">
<span class="font-body-md text-body-md text-on-surface">Oct 24, 2023</span>
<span class="inline-flex items-center px-2 py-1 rounded-full bg-error-container/40 text-on-error-container font-label-md text-label-md">
                            Due soon
                        </span>
</div>
</div>
<!-- Priority Row -->
<div class="flex items-center gap-4">
<div class="w-24 text-on-surface-variant font-label-md text-label-md flex items-center gap-2">
<span class="material-symbols-outlined text-[18px]">flag</span>
                        Priority
                    </div>
<div class="flex items-center gap-2 flex-1">
<span class="material-symbols-outlined text-tertiary-container text-[18px]" style="font-variation-settings: 'FILL' 1;">stat_2</span>
<span class="font-body-md text-body-md text-on-surface">High</span>
</div>
</div>
</div>
<!-- Divider -->
<hr class="border-outline-variant/20"/>
<!-- Description -->
<div>
<h3 class="font-headline-md text-headline-md text-on-surface mb-3">Description</h3>
<div class="prose prose-sm text-on-surface-variant font-body-md text-body-md space-y-4">
<p>We need to integrate the newly trained predictive models into the main dashboard analytics feed. This will allow users to see forecasted trends based on historical data.</p>
<ul class="list-disc pl-5 space-y-1">
<li>Ensure API endpoints are secure and rate-limited.</li>
<li>Update the UI components to handle the new data structure (forecast nodes).</li>
<li>Implement fallback states if the model inference takes longer than 2 seconds.</li>
</ul>
<p>Please coordinate with the Backend team regarding the staging environment deployment.</p>
</div>
</div>
<!-- Subtasks (Bento Style) -->
<div>
<h3 class="font-headline-md text-headline-md text-on-surface mb-3">Subtasks</h3>
<div class="space-y-2">
<label class="flex items-start gap-3 p-3 rounded-lg border border-outline-variant/30 hover:bg-surface-container-high transition-colors cursor-pointer bg-surface-container-lowest">
<input checked="" class="mt-1 rounded border-outline text-primary focus:ring-primary w-4 h-4" type="checkbox"/>
<span class="font-body-md text-body-md text-on-surface-variant line-through">Review API Documentation</span>
</label>
<label class="flex items-start gap-3 p-3 rounded-lg border border-outline-variant/30 hover:bg-surface-container-high transition-colors cursor-pointer bg-surface-container-lowest">
<input class="mt-1 rounded border-outline text-primary focus:ring-primary w-4 h-4" type="checkbox"/>
<span class="font-body-md text-body-md text-on-surface">Update Frontend Interfaces</span>
</label>
</div>
</div>
</div>
<!-- Drawer Footer (Actions) -->
<div class="p-6 border-t border-outline-variant/20 bg-surface-container-lowest space-y-4">
<button class="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-error text-error hover:bg-error-container/10 font-label-md text-label-md transition-colors">
<span class="material-symbols-outlined text-[18px]">warning</span>
                Raise Conflict
            </button>
<div class="text-center">
<button class="text-on-surface-variant hover:text-primary font-label-md text-label-md transition-colors flex items-center justify-center gap-1 mx-auto">
<span class="material-symbols-outlined text-[16px]">edit</span>
                     Edit Task Details
                 </button>
</div>
</div>
</aside>
</body></html>`;
export default html;