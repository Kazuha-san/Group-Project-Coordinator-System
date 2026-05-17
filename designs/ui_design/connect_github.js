const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Connect GitHub - Nexus</title>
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
</head>
<body class="bg-surface min-h-screen flex items-center justify-center p-margin-mobile md:p-margin-desktop font-body-md text-on-surface">
<main class="w-full max-w-[480px]">
<div class="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-container-high p-8 md:p-10 flex flex-col items-center text-center relative overflow-hidden backdrop-blur-xl">
<div class="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none rounded-xl"></div>
<div class="relative z-10 w-16 h-16 bg-surface-container-low rounded-full flex items-center justify-center mb-6 shadow-sm border border-surface-container-high">
<span class="material-symbols-outlined text-[32px] text-on-surface" style="font-variation-settings: 'FILL' 1;">
                    code
                </span>
</div>
<h1 class="font-headline-lg text-headline-lg md:font-headline-xl md:text-headline-xl text-on-surface mb-3 relative z-10">
                Connect your GitHub
            </h1>
<p class="font-body-lg text-body-lg text-on-surface-variant mb-8 relative z-10 max-w-sm">
                Link your account to automatically track commits, pull requests, and sync your workflow timeline in Nexus.
            </p>
<button class="w-full bg-primary hover:scale-[1.02] transition-transform duration-200 text-on-primary font-headline-md text-headline-md rounded-lg py-3 px-6 flex items-center justify-center gap-2 relative z-10 mb-4 shadow-sm">
                Connect GitHub
            </button>
<a class="font-body-md text-body-md text-on-surface-variant hover:text-primary transition-colors relative z-10" href="#">
                Skip for now
            </a>
</div>
<div class="mt-8 text-center flex items-center justify-center gap-2">
<span class="font-headline-md text-headline-md text-primary tracking-tight">Nexus</span>
</div>
</main>
</body></html>`;
export default html;