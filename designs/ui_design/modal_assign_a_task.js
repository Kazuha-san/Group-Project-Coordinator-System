const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Assign a Task</title>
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
<style>body {
    background-image: url(https://lh3.googleusercontent.com/aida-public/AB6AXuBv-BsF4etVHSabFcdU3nW2DFMqdJJhY9whPI_ufRwBUC0zQjWRRvl27CA-7yhd__8UAmhqNNIJPxoC8pmq_AVxMGOl9bh8C5pPO31a1bZE9MtuoSllKNk1aBUQ-7M1x05Z85KYpjICr5eyQ27j1LXkfjNDMBpTpD7S9TmlodoxY-WVno49xihRAymH26Xm1slnJNVbVRrMVA26v0PLoqf-6TwtnYYQO4_te9kIjy7z9WqZFuBjEZLvMszVfpvWZSQriRhKdIte9DmX);
    background-size: cover;
    background-position: center
    }</style>
</head>
<body class="bg-background min-h-screen font-body-md text-on-background relative flex items-center justify-center p-margin-mobile md:p-margin-desktop">
<!-- Overlay -->
<div class="fixed inset-0 bg-inverse-surface/40 backdrop-blur-md z-40"></div>
<!-- Modal Container -->
<main class="relative z-50 w-full max-w-[520px] bg-surface-container-lowest rounded-xl shadow-[0px_10px_30px_rgba(0,0,0,0.08)] border border-surface-container-highest overflow-hidden flex flex-col">
<!-- Header -->
<header class="px-card-padding py-6 border-b border-surface-container-highest flex items-center justify-between bg-surface-container-lowest">
<h1 class="font-headline-lg text-headline-lg text-on-surface">Assign a Task</h1>
<button class="text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high p-2 rounded-full transition-colors flex items-center justify-center">
<span class="material-symbols-outlined">close</span>
</button>
</header>
<!-- Form Body -->
<div class="p-card-padding flex flex-col gap-6 overflow-y-auto max-h-[716px]">
<!-- Task Title -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant" for="task-title">TASK TITLE</label>
<input class="w-full bg-surface-container-low border-none rounded-lg px-4 py-3 font-body-lg text-body-lg text-on-surface focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-colors placeholder:text-on-surface-variant/50" id="task-title" placeholder="e.g. Design Landing Page" type="text"/>
</div>
<!-- Description -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant" for="task-desc">DESCRIPTION</label>
<textarea class="w-full bg-surface-container-low border-none rounded-lg px-4 py-3 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-colors resize-none placeholder:text-on-surface-variant/50" id="task-desc" placeholder="Provide details about the task..." rows="3"></textarea>
</div>
<!-- Due Date -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant" for="due-date">DUE DATE</label>
<div class="relative">
<span class="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">calendar_today</span>
<input class="w-full bg-surface-container-low border-none rounded-lg pl-12 pr-4 py-3 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest transition-colors" id="due-date" type="date"/>
</div>
</div>
<!-- Assign To (Custom Select Look) -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant">ASSIGN TO</label>
<button class="w-full bg-surface-container-low border border-transparent rounded-lg px-4 py-3 flex items-center justify-between hover:bg-surface-container-high transition-colors focus:ring-2 focus:ring-primary focus:bg-surface-container-lowest group">
<div class="flex items-center gap-3">
<img alt="Avatar" class="w-8 h-8 rounded-full object-cover" data-alt="A portrait of a young professional woman with a calm expression, softly lit against a neutral studio background. The lighting is flattering and modern, fitting a high-end corporate profile picture. Colors are natural with soft contrast." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDVI9xc2hTr56A0jV55BKQHXEKBapWfK4hasVZRrHRrE2XOgtJQqa0Y_EPvCO9RfohUr7ndpCKpYy6G9kZLBtioYPWt8Z2I_uwlaka0lCg_MgwQ_wGZ3jCWrF89en3lzIubGpwyZvMJjd9Zg34QSu0sS9jm9GkWnO3FklJ5bp8BSLifThiEpyykjtp9121RSI3CWbyhyEFupbtuUzyg5fN6cJE5KG7U7zf19RgMWJP53QNisyhUSgy3Br6ouJlQ0kxsAXJzRtHOZb-O"/>
<div class="flex flex-col items-start">
<span class="font-body-md text-body-md text-on-surface font-semibold">Sarah Jenkins</span>
<span class="font-label-md text-label-md text-on-surface-variant">Lead Designer</span>
</div>
</div>
<span class="material-symbols-outlined text-on-surface-variant group-hover:text-on-surface transition-colors">expand_more</span>
</button>
</div>
<!-- Status Segmented Control -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant">STATUS</label>
<div class="flex bg-surface-container-low p-1 rounded-lg">
<button class="flex-1 py-2 font-body-md text-body-md text-on-surface bg-surface-container-lowest rounded shadow-sm font-semibold transition-all">To Do</button>
<button class="flex-1 py-2 font-body-md text-body-md text-on-surface-variant hover:text-on-surface transition-all">In Progress</button>
<button class="flex-1 py-2 font-body-md text-body-md text-on-surface-variant hover:text-on-surface transition-all">Done</button>
</div>
</div>
</div>
<!-- Footer -->
<footer class="px-card-padding py-6 border-t border-surface-container-highest bg-surface-container-lowest flex flex-col gap-4">
<div class="flex items-center justify-end gap-3 w-full">
<button class="px-6 py-2.5 rounded-lg font-body-md text-body-md font-semibold text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors">
                    Cancel
                </button>
<button class="px-6 py-2.5 rounded-lg font-body-md text-body-md font-semibold text-on-primary bg-primary hover:scale-[1.02] shadow-sm transition-transform flex items-center justify-center">
                    Assign Task
                </button>
</div>
<!-- Info Line -->
<div class="flex items-center gap-2 text-on-surface-variant bg-surface p-3 rounded-lg">
<span class="material-symbols-outlined text-primary text-[20px]">mail</span>
<p class="font-body-md text-body-md text-[13px]">An email notification will be sent to the assigned member.</p>
</div>
</footer>
</main>
</body></html>`;
export default html;