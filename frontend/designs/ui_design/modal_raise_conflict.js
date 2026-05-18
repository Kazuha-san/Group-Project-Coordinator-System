const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Raise a Conflict</title>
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
</head>
<body class="bg-background text-on-background min-h-screen flex items-center justify-center p-4">
<!-- Modal Backdrop -->
<div class="fixed inset-0 bg-inverse-surface/40 backdrop-blur-md z-40 flex items-center justify-center p-margin-mobile md:p-margin-desktop">
<!-- Modal Container -->
<div class="bg-surface-container-lowest w-full max-w-2xl rounded-xl shadow-lg border border-outline-variant/30 overflow-hidden flex flex-col z-50">
<!-- Modal Header -->
<div class="flex items-center justify-between px-6 py-5 border-b border-outline-variant/20 bg-surface">
<div class="flex items-center gap-3">
<div class="w-10 h-10 rounded-full bg-error-container flex items-center justify-center">
<span class="material-symbols-outlined text-error font-[24px]" style="font-variation-settings: 'FILL' 1;">warning</span>
</div>
<div>
<h2 class="font-headline-md text-headline-md text-on-surface">Raise a Conflict</h2>
<p class="font-body-md text-body-md text-on-surface-variant mt-1">Report a project blocker or interpersonal issue.</p>
</div>
</div>
<button class="text-on-surface-variant hover:bg-surface-container-high p-2 rounded-full transition-colors flex items-center justify-center">
<span class="material-symbols-outlined">close</span>
</button>
</div>
<!-- Modal Body -->
<div class="p-6 overflow-y-auto max-h-[716px]">
<!-- Step 1: Conflict Type -->
<div class="mb-8">
<label class="font-label-md text-label-md text-on-surface-variant block mb-4 uppercase tracking-wider">Step 1: Select Conflict Type</label>
<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
<!-- Task Conflict Tile (Selected) -->
<div class="relative group cursor-pointer">
<input checked="" class="peer sr-only" id="type_task" name="conflict_type" type="radio"/>
<label class="block w-full p-5 rounded-xl border-2 border-primary bg-primary/5 cursor-pointer transition-all hover:bg-primary/10" for="type_task">
<div class="flex flex-col items-center text-center gap-3">
<div class="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary">
<span class="material-symbols-outlined font-[32px]" style="font-variation-settings: 'FILL' 1;">task</span>
</div>
<div>
<h3 class="font-headline-md text-[18px] text-on-surface">Task Conflict</h3>
<p class="font-body-md text-body-md text-on-surface-variant mt-1">Blockers related to specific project tasks.</p>
</div>
</div>
<div class="absolute top-4 right-4 text-primary bg-surface-container-lowest rounded-full p-0.5">
<span class="material-symbols-outlined font-[20px]" style="font-variation-settings: 'FILL' 1;">check_circle</span>
</div>
</label>
</div>
<!-- Member Conflict Tile (Unselected) -->
<div class="relative group cursor-pointer">
<input class="peer sr-only" id="type_member" name="conflict_type" type="radio"/>
<label class="block w-full p-5 rounded-xl border-2 border-outline-variant/30 bg-surface-container-lowest cursor-pointer transition-all hover:bg-surface-container-high peer-checked:border-primary peer-checked:bg-primary/5" for="type_member">
<div class="flex flex-col items-center text-center gap-3">
<div class="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
<span class="material-symbols-outlined font-[32px]">person_off</span>
</div>
<div>
<h3 class="font-headline-md text-[18px] text-on-surface">Member Conflict</h3>
<p class="font-body-md text-body-md text-on-surface-variant mt-1">Interpersonal issues or team misalignments.</p>
</div>
</div>
<div class="absolute top-4 right-4 text-primary bg-surface-container-lowest rounded-full p-0.5 hidden peer-checked:block">
<span class="material-symbols-outlined font-[20px]" style="font-variation-settings: 'FILL' 1;">check_circle</span>
</div>
</label>
</div>
</div>
</div>
<!-- Step 2: Details (Task Conflict Conditional) -->
<div class="space-y-6 bg-surface p-5 rounded-xl border border-outline-variant/20">
<label class="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider mb-2">Step 2: Provide Details</label>
<div>
<label class="block font-body-md text-body-md font-semibold text-on-surface mb-2" for="task_dropdown">Select Blocked Task</label>
<div class="relative">
<select class="w-full bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md rounded-lg focus:ring-2 focus:ring-primary focus:border-primary block p-3 appearance-none" id="task_dropdown">
<option disabled="" selected="" value="">Choose a task from your active sprint...</option>
<option value="t1">Design System Implementation</option>
<option value="t2">Database Migration Phase 2</option>
<option value="t3">Client Presentation Deck</option>
</select>
<div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-on-surface-variant">
<span class="material-symbols-outlined">expand_more</span>
</div>
</div>
</div>
<div>
<label class="block font-body-md text-body-md font-semibold text-on-surface mb-2" for="conflict_reason">Reason for Conflict</label>
<textarea class="block p-3 w-full font-body-md text-body-md text-on-surface bg-surface-container-lowest rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary resize-none placeholder-on-surface-variant/50" id="conflict_reason" placeholder="Describe the blocker, missing resources, or technical dependencies..." rows="4"></textarea>
</div>
</div>
</div>
<!-- Modal Footer -->
<div class="border-t border-outline-variant/20 bg-surface px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
<div class="flex items-center gap-2 text-on-surface-variant font-label-md text-label-md bg-surface-container-high px-3 py-1.5 rounded-full">
<span class="material-symbols-outlined font-[16px]">notifications_active</span>
<span>The project leader will be notified immediately</span>
</div>
<div class="flex items-center gap-3 w-full sm:w-auto">
<button class="font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-high px-5 py-2.5 rounded-lg transition-colors w-full sm:w-auto" type="button">
                        Cancel
                    </button>
<button class="font-label-md text-label-md bg-error text-on-error hover:bg-error/90 hover:scale-[1.02] transition-all px-6 py-2.5 rounded-lg shadow-sm flex items-center justify-center gap-2 w-full sm:w-auto" type="button">
<span class="material-symbols-outlined font-[18px]">gavel</span>
                        Submit Conflict
                    </button>
</div>
</div>
</div>
</div>
</body></html>`;
export default html;