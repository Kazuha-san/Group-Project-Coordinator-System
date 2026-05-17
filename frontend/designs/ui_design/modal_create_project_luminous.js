const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Create New Project</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&amp;display=swap" rel="stylesheet"/>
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
        .glass-overlay {
            background: rgba(248, 250, 252, 0.6);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
        }
        .glass-card {
            background: rgba(255, 255, 255, 0.9);
            backdrop-filter: blur(24px);
            -webkit-backdrop-filter: blur(24px);
            border: 1px solid rgba(255, 255, 255, 0.5);
            box-shadow: 0 10px 40px -10px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(224, 227, 229, 0.5);
        }
        .input-glass {
            background: rgba(247, 249, 251, 0.8);
            border: 1px solid transparent;
            transition: all 0.2s ease;
        }
        .input-glass:focus-within {
            background: #ffffff;
            border-color: #4648d4;
            box-shadow: 0 0 0 3px rgba(70, 72, 212, 0.1);
        }
    </style>
</head>
<body class="bg-surface font-body-md text-on-surface antialiased min-h-screen">
<!-- Modal Overlay -->
<div class="fixed inset-0 z-50 flex items-center justify-center p-4 glass-overlay">
<!-- Modal Card -->
<div class="w-full max-w-[560px] glass-card rounded-[24px] overflow-hidden flex flex-col transform scale-100 transition-all">
<!-- Header -->
<div class="flex items-center justify-between px-card-padding py-6 border-b border-surface-container-high/50">
<h2 class="font-headline-md text-headline-md text-on-surface">New Project</h2>
<button class="text-on-surface-variant hover:text-on-surface transition-colors p-2 rounded-full hover:bg-surface-container-low">
<span class="material-symbols-outlined text-[24px]" style="font-variation-settings: 'FILL' 0;">close</span>
</button>
</div>
<!-- Body -->
<div class="px-card-padding py-8 flex flex-col gap-6">
<!-- Project Name -->
<div class="flex flex-col gap-2">
<input class="w-full bg-transparent border-0 border-b-2 border-surface-container-high focus:border-primary focus:ring-0 px-0 py-3 font-headline-lg text-headline-lg text-on-surface placeholder:text-outline-variant transition-colors" placeholder="Project Name" type="text"/>
</div>
<!-- Description -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Description</label>
<div class="input-glass rounded-xl overflow-hidden">
<textarea class="w-full bg-transparent border-0 focus:ring-0 px-4 py-3 font-body-md text-body-md text-on-surface resize-none placeholder:text-outline-variant" placeholder="Briefly describe the project goals..." rows="3"></textarea>
</div>
</div>
<!-- GitHub Repo URL -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">GitHub Repository</label>
<div class="input-glass rounded-xl flex items-center px-4 py-1">
<span class="material-symbols-outlined text-outline-variant mr-2 text-[20px]" style="font-variation-settings: 'FILL' 0;">code</span>
<input class="w-full bg-transparent border-0 focus:ring-0 px-0 py-2 font-body-md text-body-md text-on-surface placeholder:text-outline-variant" placeholder="https://github.com/username/repo" type="url"/>
</div>
</div>
<!-- Deadline -->
<div class="flex flex-col gap-2">
<label class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Deadline</label>
<div class="input-glass rounded-xl flex items-center px-4 py-1">
<span class="material-symbols-outlined text-outline-variant mr-2 text-[20px]" style="font-variation-settings: 'FILL' 0;">calendar_today</span>
<input class="w-full bg-transparent border-0 focus:ring-0 px-0 py-2 font-body-md text-body-md text-on-surface text-outline-variant" type="date"/>
</div>
</div>
</div>
<!-- Footer -->
<div class="px-card-padding py-6 bg-surface-container-lowest/50 border-t border-surface-container-high/50 flex items-center justify-between">
<button class="font-body-md text-body-md font-semibold text-on-surface-variant hover:text-on-surface px-6 py-2.5 rounded-lg transition-colors">
                    Cancel
                </button>
<button class="font-body-md text-body-md font-semibold bg-primary/50 text-on-primary/50 px-6 py-2.5 rounded-lg cursor-not-allowed" disabled="">
                    Create Project
                </button>
</div>
</div>
</div>
</body></html>`;
export default html;