const html = `<!DOCTYPE html>

<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Finish Account Setup</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    colors: {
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
                    borderRadius: {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    spacing: {
                        "margin-mobile": "16px",
                        "base-unit": "4px",
                        "gutter": "24px",
                        "card-padding": "24px",
                        "margin-desktop": "32px"
                    },
                    fontFamily: {
                        "headline-md": ["Sora", "sans-serif"],
                        "headline-lg-mobile": ["Sora", "sans-serif"],
                        "body-md": ["Sora", "sans-serif"],
                        "body-lg": ["Sora", "sans-serif"],
                        "headline-xl": ["Sora", "sans-serif"],
                        "headline-lg": ["Sora", "sans-serif"],
                        "label-md": ["Sora", "sans-serif"]
                    },
                    fontSize: {
                        "headline-md": ["20px", { lineHeight: "1.4", fontWeight: "600" }],
                        "headline-lg-mobile": ["20px", { lineHeight: "1.3", fontWeight: "600" }],
                        "body-md": ["14px", { lineHeight: "1.5", fontWeight: "400" }],
                        "body-lg": ["16px", { lineHeight: "1.6", fontWeight: "400" }],
                        "headline-xl": ["32px", { lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "600" }],
                        "headline-lg": ["24px", { lineHeight: "1.3", fontWeight: "600" }],
                        "label-md": ["12px", { lineHeight: "1", letterSpacing: "0.05em", fontWeight: "600" }]
                    }
                }
            }
        }
    </script>
<style>
        body { font-family: 'Sora', sans-serif; }
    </style>
</head>
<body class="bg-background text-on-background min-h-screen flex items-center justify-center p-4">
<!-- Focused View Minimal Header (Back to Main Exception) -->
<header class="fixed top-0 left-0 w-full p-4 flex items-center z-50 pointer-events-none">
<a aria-label="Back" class="pointer-events-auto inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors shadow-[0_4px_20px_rgba(0,0,0,0.03)]" href="#">
<span class="material-symbols-outlined text-lg" data-icon="arrow_back">arrow_back</span>
</a>
</header>
<div class="w-full max-w-[480px] flex flex-col gap-6">
<!-- Progress Bar (Shared Component Logic) -->
<div class="flex gap-2">
<div class="h-2 rounded-full bg-primary flex-1"></div>
<div class="h-2 rounded-full bg-primary flex-1"></div>
<div class="h-2 rounded-full bg-primary flex-1"></div>
</div>
<!-- Bento Card -->
<div class="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-surface-container flex flex-col gap-6">
<!-- Header -->
<div class="flex flex-col gap-2">
<div class="flex items-center gap-3">
<h1 class="text-headline-lg text-on-surface">Finish setting up your Nexus account</h1>
<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container/20 text-secondary text-label-md">
<span class="material-symbols-outlined text-[14px]" data-icon="check_circle">check_circle</span>
                        Google linked
                    </span>
</div>
<p class="text-body-md text-on-surface-variant">Choose a username to complete your account</p>
</div>
<!-- Form -->
<form class="flex flex-col gap-5">
<!-- Username Input -->
<div class="flex flex-col gap-2">
<label class="text-body-md font-semibold text-on-surface" for="username">Username</label>
<input class="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors text-body-lg text-on-surface placeholder:text-outline" id="username" placeholder="e.g. alex_dev" required="" type="text"/>
</div>
<!-- Password Input -->
<div class="flex flex-col gap-2">
<label class="text-body-md font-semibold text-on-surface" for="password">Create password</label>
<input class="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors text-body-lg text-on-surface" id="password" required="" type="password"/>
</div>
<!-- Confirm Password Input -->
<div class="flex flex-col gap-2">
<label class="text-body-md font-semibold text-on-surface" for="confirm_password">Confirm password</label>
<input class="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors text-body-lg text-on-surface" id="confirm_password" required="" type="password"/>
</div>
<!-- Submit Button -->
<button class="w-full h-12 rounded-lg bg-primary text-on-primary font-semibold text-body-lg hover:scale-[1.02] transition-transform shadow-[0_4px_14px_rgba(70,72,212,0.25)] mt-2" type="submit">
                    Create account
                </button>
</form>
<!-- Trust Badges -->
<div class="flex flex-col gap-2 pt-4 border-t border-surface-container text-body-md text-on-surface-variant">
<div class="flex items-center gap-2">
<span class="material-symbols-outlined text-[18px] text-outline" data-icon="shield">shield</span>
<span class="">Secured with Supabase Auth</span>
</div>
<div class="flex items-center gap-2">
<span class="material-symbols-outlined text-[18px] text-outline" data-icon="info">info</span>
<span class="">GitHub can be linked after sign-in</span>
</div>
</div>
</div>
<!-- Back Link -->
<div class="text-center">
<a class="inline-flex items-center gap-1 text-body-md text-outline hover:text-on-surface transition-colors" href="#">
<span class="material-symbols-outlined text-[16px]" data-icon="arrow_left">arrow_left</span>
                Back to start
            </a>
</div>
</div>
</body></html>`;
export default html;