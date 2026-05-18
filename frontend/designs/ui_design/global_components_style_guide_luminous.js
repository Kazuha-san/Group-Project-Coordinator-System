const html = `<!DOCTYPE html>

<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus | Global Components Style Guide</title>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@100..800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<script id="tailwind-config">
        tailwind.config = {
          darkMode: "class",
          theme: {
            extend: {
              "colors": {
                      "on-error": "#ffffff",
                      "error-container": "#ffdad6",
                      "inverse-surface": "#2d3133",
                      "surface-container-lowest": "#ffffff",
                      "on-tertiary-container": "#fffbff",
                      "on-primary-fixed": "#07006c",
                      "tertiary-fixed": "#ffddb8",
                      "surface-container": "#eceef0",
                      "on-tertiary": "#ffffff",
                      "on-background": "#191c1e",
                      "on-surface": "#191c1e",
                      "on-secondary": "#ffffff",
                      "primary-fixed-dim": "#c0c1ff",
                      "tertiary-container": "#a36700",
                      "primary-container": "#6063ee",
                      "primary": "#4648d4",
                      "secondary-fixed-dim": "#4edea3",
                      "secondary": "#006c49",
                      "surface": "#f7f9fb",
                      "on-tertiary-fixed-variant": "#653e00",
                      "inverse-on-surface": "#eff1f3",
                      "error": "#ba1a1a",
                      "surface-dim": "#d8dadc",
                      "surface-variant": "#e0e3e5",
                      "surface-tint": "#494bd6",
                      "secondary-container": "#6cf8bb",
                      "on-tertiary-fixed": "#2a1700",
                      "background": "#f7f9fb",
                      "on-secondary-container": "#00714d",
                      "inverse-primary": "#c0c1ff",
                      "surface-container-low": "#f2f4f6",
                      "surface-bright": "#f7f9fb",
                      "surface-container-highest": "#e0e3e5",
                      "on-primary": "#ffffff",
                      "on-error-container": "#93000a",
                      "surface-container-high": "#e6e8ea",
                      "on-primary-container": "#fffbff",
                      "on-surface-variant": "#464554",
                      "on-secondary-fixed-variant": "#005236",
                      "secondary-fixed": "#6ffbbe",
                      "primary-fixed": "#e1e0ff",
                      "tertiary": "#825100",
                      "outline": "#767586",
                      "outline-variant": "#c7c4d7",
                      "on-secondary-fixed": "#002113",
                      "on-primary-fixed-variant": "#2f2ebe",
                      "tertiary-fixed-dim": "#ffb95f"
              },
              "borderRadius": {
                      "DEFAULT": "0.25rem",
                      "lg": "0.5rem",
                      "xl": "0.75rem",
                      "full": "9999px"
              },
              "spacing": {
                      "base-unit": "4px",
                      "gutter": "24px",
                      "margin-desktop": "32px",
                      "card-padding": "24px",
                      "margin-mobile": "16px"
              },
              "fontFamily": {
                      "body-lg": ["Sora"],
                      "headline-xl": ["Sora"],
                      "headline-md": ["Sora"],
                      "headline-lg-mobile": ["Sora"],
                      "body-md": ["Sora"],
                      "label-md": ["Sora"],
                      "headline-lg": ["Sora"]
              },
              "fontSize": {
                      "body-lg": ["16px", {"lineHeight": "1.6", "fontWeight": "400"}],
                      "headline-xl": ["32px", {"lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "600"}],
                      "headline-md": ["20px", {"lineHeight": "1.4", "fontWeight": "600"}],
                      "headline-lg-mobile": ["20px", {"lineHeight": "1.3", "fontWeight": "600"}],
                      "body-md": ["14px", {"lineHeight": "1.5", "fontWeight": "400"}],
                      "label-md": ["12px", {"lineHeight": "1", "letterSpacing": "0.05em", "fontWeight": "600"}],
                      "headline-lg": ["24px", {"lineHeight": "1.3", "fontWeight": "600"}]
              }
            },
          },
        }
    </script>
<style>
        body { font-family: 'Sora', sans-serif; }
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
            display: inline-block;
            vertical-align: middle;
        }
        .skeleton-shimmer {
            background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite linear;
        }
        @keyframes shimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
        }
        .pulse-dots span { animation: pulse 1s infinite; }
        .pulse-dots span:nth-child(2) { animation-delay: 0.2s; }
        .pulse-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes pulse {
            0%, 100% { opacity: 0.3; transform: scale(0.8); }
            50% { opacity: 1; transform: scale(1); }
        }
        .live-dot { animation: livePulse 2s infinite; }
        @keyframes livePulse {
            0% { box-shadow: 0 0 0 0 rgba(0, 108, 73, 0.4); }
            70% { box-shadow: 0 0 0 8px rgba(0, 108, 73, 0); }
            100% { box-shadow: 0 0 0 0 rgba(0, 108, 73, 0); }
        }
    </style>
</head>
<body class="bg-surface text-on-surface min-h-screen">
<!-- TopNavBar Navigation Shell -->
<nav class="bg-surface/80 backdrop-blur-xl text-primary font-headline-md text-headline-md shadow-sm docked full-width top-0 sticky z-50 flex justify-between items-center w-full px-margin-desktop h-16 max-w-[1440px] mx-auto">
<div class="flex items-center gap-2">
<span class="font-headline-lg text-headline-lg tracking-tight text-primary">Nexus</span>
<span class="hidden md:block text-on-surface-variant font-body-md text-body-md opacity-60 ml-2">Style Guide</span>
</div>
<div class="hidden md:flex gap-8 items-center">
<a class="text-primary font-bold transition-colors" href="#">Components</a>
<a class="text-on-surface-variant hover:bg-surface-container-high transition-colors px-3 py-1 rounded-xl" href="#">Documentation</a>
<a class="text-on-surface-variant hover:bg-surface-container-high transition-colors px-3 py-1 rounded-xl" href="#">Tokens</a>
</div>
<div class="flex items-center gap-4">
<button class="material-symbols-outlined text-on-surface-variant hover:bg-surface-container-high p-2 rounded-full transition-colors" data-icon="notifications">notifications</button>
<button class="material-symbols-outlined text-on-surface-variant hover:bg-surface-container-high p-2 rounded-full transition-colors" data-icon="account_circle">account_circle</button>
</div>
</nav>
<div class="flex">
<!-- SideNavBar Desktop -->
<aside class="hidden lg:flex flex-col h-screen w-64 fixed left-0 top-0 pt-20 pb-6 px-4 space-y-2 bg-surface/90 backdrop-blur-xl border-r border-outline-variant/30 shadow-md">
<div class="flex items-center gap-3 px-4 py-3 bg-primary/10 text-primary border-l-4 border-primary rounded-r-xl font-semibold transition-all">
<span class="material-symbols-outlined" data-icon="dashboard">dashboard</span>
<span class="font-body-md text-body-md">Dashboard</span>
</div>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-all hover:scale-[1.02]" href="#">
<span class="material-symbols-outlined" data-icon="view_kanban">view_kanban</span>
<span class="font-body-md text-body-md">Kanban</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-all hover:scale-[1.02]" href="#">
<span class="material-symbols-outlined" data-icon="timeline">timeline</span>
<span class="font-body-md text-body-md">Timeline</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-all hover:scale-[1.02]" href="#">
<span class="material-symbols-outlined" data-icon="priority_high">priority_high</span>
<span class="font-body-md text-body-md">Conflict Feed</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-all hover:scale-[1.02]" href="#">
<span class="material-symbols-outlined" data-icon="group">group</span>
<span class="font-body-md text-body-md">Team</span>
</a>
<div class="mt-auto pt-6 border-t border-outline-variant/30 space-y-1">
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-all" href="#">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
<span class="font-body-md text-body-md">Settings</span>
</a>
<a class="flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high rounded-xl transition-all" href="#">
<span class="material-symbols-outlined" data-icon="help_outline">help_outline</span>
<span class="font-body-md text-body-md">Help</span>
</a>
</div>
</aside>
<!-- Main Content Canvas -->
<main class="flex-1 lg:ml-64 p-6 md:p-12 space-y-16">
<!-- Section 1: Loading States -->
<section class="space-y-8">
<div class="flex items-baseline gap-4">
<h2 class="font-headline-lg text-headline-lg text-primary">Loading States</h2>
<span class="text-on-surface-variant font-body-md text-body-md opacity-50">Visual feedback for async operations</span>
</div>
<div class="grid grid-cols-1 md:grid-cols-2 gap-8">
<!-- Full-page (Simulated) -->
<div class="bg-white p-card-padding rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 flex flex-col items-center justify-center min-h-[300px]">
<div class="relative w-16 h-16">
<div class="absolute inset-0 rounded-full border-4 border-primary/10"></div>
<div class="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
</div>
<p class="mt-6 text-on-surface-variant font-body-md text-body-md">Synchronizing your workspace...</p>
</div>
<!-- Skeleton Section -->
<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
<div class="bg-white p-6 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 space-y-4">
<div class="w-12 h-12 rounded-lg skeleton-shimmer"></div>
<div class="h-4 w-3/4 rounded skeleton-shimmer"></div>
<div class="h-3 w-1/2 rounded skeleton-shimmer"></div>
</div>
<div class="bg-white p-6 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 space-y-4">
<div class="w-12 h-12 rounded-lg skeleton-shimmer"></div>
<div class="h-4 w-3/4 rounded skeleton-shimmer"></div>
<div class="h-3 w-1/2 rounded skeleton-shimmer"></div>
</div>
<div class="bg-white p-6 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 space-y-4">
<div class="w-12 h-12 rounded-lg skeleton-shimmer"></div>
<div class="h-4 w-3/4 rounded skeleton-shimmer"></div>
<div class="h-3 w-1/2 rounded skeleton-shimmer"></div>
</div>
</div>
</div>
<!-- Inline State -->
<div class="bg-white p-6 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 inline-flex items-center gap-3">
<span class="text-on-surface-variant font-body-md text-body-md">Calculating...</span>
<div class="flex gap-1 pulse-dots">
<span class="w-1.5 h-1.5 rounded-full bg-primary"></span>
<span class="w-1.5 h-1.5 rounded-full bg-primary"></span>
<span class="w-1.5 h-1.5 rounded-full bg-primary"></span>
</div>
</div>
</section>
<!-- Section 2: Toast Notifications -->
<section class="space-y-8 relative">
<div class="flex items-baseline gap-4">
<h2 class="font-headline-lg text-headline-lg text-primary">Toast Notifications</h2>
<span class="text-on-surface-variant font-body-md text-body-md opacity-50">Global feedback overlays</span>
</div>
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
<!-- Success -->
<div class="bg-white rounded-xl shadow-[0px_10px_30px_rgba(0,0,0,0.08)] border border-secondary/10 overflow-hidden relative group">
<div class="p-4 flex items-center gap-3">
<div class="p-2 rounded-full bg-secondary-container/30 text-secondary">
<span class="material-symbols-outlined" data-icon="check_circle">check_circle</span>
</div>
<span class="font-body-md text-body-md text-on-surface">Task assigned successfully</span>
</div>
<div class="h-1 bg-secondary w-2/3 absolute bottom-0 left-0"></div>
</div>
<!-- Error -->
<div class="bg-white rounded-xl shadow-[0px_10px_30px_rgba(0,0,0,0.08)] border border-error/10 overflow-hidden relative">
<div class="p-4 flex items-center gap-3">
<div class="p-2 rounded-full bg-error-container/30 text-error">
<span class="material-symbols-outlined" data-icon="error">error</span>
</div>
<span class="font-body-md text-body-md text-on-surface">Failed to connect to GitHub</span>
</div>
<div class="h-1 bg-error w-1/2 absolute bottom-0 left-0"></div>
</div>
<!-- Warning -->
<div class="bg-white rounded-xl shadow-[0px_10px_30px_rgba(0,0,0,0.08)] border border-tertiary/10 overflow-hidden relative">
<div class="p-4 flex items-center gap-3">
<div class="p-2 rounded-full bg-tertiary-fixed/30 text-tertiary">
<span class="material-symbols-outlined" data-icon="warning">warning</span>
</div>
<span class="font-body-md text-body-md text-on-surface">Deadline approaching</span>
</div>
<div class="h-1 bg-tertiary w-4/5 absolute bottom-0 left-0"></div>
</div>
<!-- Info -->
<div class="bg-white rounded-xl shadow-[0px_10px_30px_rgba(0,0,0,0.08)] border border-primary/10 overflow-hidden relative">
<div class="p-4 flex items-center gap-3">
<div class="p-2 rounded-full bg-primary-fixed/30 text-primary">
<span class="material-symbols-outlined" data-icon="info">info</span>
</div>
<span class="font-body-md text-body-md text-on-surface">New team member joined</span>
</div>
<div class="h-1 bg-primary w-full absolute bottom-0 left-0"></div>
</div>
</div>
</section>
<!-- Section 3 & 5: Empty & Error States -->
<div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
<!-- Empty State -->
<section class="space-y-8">
<div class="flex items-baseline gap-4">
<h2 class="font-headline-lg text-headline-lg text-primary">Empty State</h2>
</div>
<div class="bg-white p-12 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 flex flex-col items-center text-center">
<div class="w-48 h-48 mb-8 flex items-center justify-center bg-surface-container rounded-full">
<div class="relative">
<div class="w-24 h-24 border-4 border-primary/20 rounded-xl transform rotate-12"></div>
<div class="absolute inset-0 w-24 h-24 border-4 border-primary/40 rounded-xl transform -rotate-6 bg-white/50 backdrop-blur-sm"></div>
<span class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 material-symbols-outlined text-primary text-4xl" data-icon="cloud_done">cloud_done</span>
</div>
</div>
<h3 class="font-headline-md text-headline-md text-on-surface mb-2">No active conflicts found</h3>
<p class="font-body-md text-body-md text-on-surface-variant max-w-sm mb-8">Everything looks clear! Conflicts will appear here if the AI detects blockers.</p>
<button class="bg-primary text-on-primary px-6 py-3 rounded-full font-semibold hover:scale-[1.02] transition-transform active:scale-95 shadow-md shadow-primary/20">
                            Refresh Feed
                        </button>
</div>
</section>
<!-- Error State -->
<section class="space-y-8">
<div class="flex items-baseline gap-4">
<h2 class="font-headline-lg text-headline-lg text-primary">Error States</h2>
</div>
<div class="bg-error-container/20 p-card-padding rounded-xl border border-error/20 flex flex-col items-start h-full justify-center">
<div class="p-3 rounded-xl bg-error/10 text-error mb-6">
<span class="material-symbols-outlined text-4xl" data-icon="warning">warning</span>
</div>
<h3 class="font-headline-md text-headline-md text-on-error-container mb-4">Connection Timeout</h3>
<p class="font-body-md text-body-md text-on-surface-variant mb-8 leading-relaxed">Nexus AI engine failed to synchronize with the external repository. Please check your network connection or API permissions.</p>
<button class="bg-error text-on-error px-6 py-2 rounded-lg font-semibold hover:scale-[1.02] transition-transform active:scale-95">
                            Try Again
                        </button>
</div>
</section>
</div>
<!-- Section 4: Realtime Indicators -->
<section class="space-y-8 pb-20">
<div class="flex items-baseline gap-4">
<h2 class="font-headline-lg text-headline-lg text-primary">Realtime Indicators</h2>
<span class="text-on-surface-variant font-body-md text-body-md opacity-50">Live status monitoring</span>
</div>
<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter">
<!-- System Status Card -->
<div class="bg-white p-6 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 flex items-center justify-between">
<div class="flex items-center gap-4">
<div class="p-3 bg-secondary/10 rounded-full">
<span class="material-symbols-outlined text-secondary" data-icon="dns">dns</span>
</div>
<div>
<h4 class="font-body-lg text-body-lg text-on-surface font-semibold">System Status</h4>
<p class="text-on-surface-variant font-body-md text-body-md">All services operational</p>
</div>
</div>
<div class="flex items-center gap-2 px-3 py-1.5 bg-secondary/10 rounded-full">
<span class="w-2 h-2 rounded-full bg-secondary live-dot"></span>
<span class="text-secondary font-label-md text-label-md uppercase tracking-wider">Live Sync</span>
</div>
</div>
<!-- Activity Feed Item -->
<div class="bg-white p-6 rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.03)] border border-surface-variant/50 space-y-4">
<div class="flex items-center justify-between">
<h4 class="font-body-lg text-body-lg text-on-surface font-semibold">GitHub Activity</h4>
<div class="flex items-center gap-2">
<span class="w-2 h-2 rounded-full bg-secondary live-dot"></span>
<span class="text-secondary font-label-md text-label-md">Live</span>
</div>
</div>
<div class="flex items-center gap-3 p-3 bg-surface rounded-lg">
<img alt="User" class="w-10 h-10 rounded-full border-2 border-white shadow-sm" data-alt="A professional headshot of a young software developer with a clean, minimalist background. The lighting is soft and natural, emphasizing a professional yet approachable demeanor. High-key aesthetic with cool blue and white tones that match a corporate modern UI design." src="https://lh3.googleusercontent.com/aida-public/AB6AXuDAN6wT9DaVP3zkPFSDknYf1PwlZL0sFE4FJ-nvipDmZLKeB6IrHrwgAv96ytlx5LinQIlJIBL3OyggJzZVjmDtsZduFOQR1Z_8yOrxuhbrhqfZrW9jHrfUXieWeWycAUFFEVJumJKwWPwWKn6IG6O1IpLzOxpDjM1uldypj7wSWsiLFK7kKi3Z4KBuw-pX-Hv7iuL2HEmGxda6JK8dMSTNAKGLkc0_24bYEKENo5r3tLox0ORONtW3JMieJrGsAqr-KDR6BLo1t05Q"/>
<div>
<p class="font-body-md text-body-md"><span class="font-semibold">Alex Chen</span> pushed to <code class="bg-primary/5 text-primary px-1 rounded">main</code></p>
<p class="text-on-surface-variant text-[12px] opacity-70">2 minutes ago</p>
</div>
</div>
</div>
</div>
</section>
</main>
</div>
<!-- Mobile Navigation Shell (BottomNavBar) -->
<div class="md:hidden fixed bottom-0 left-0 right-0 bg-surface/95 backdrop-blur-xl border-t border-outline-variant/30 flex justify-around items-center h-16 px-4 z-50">
<button class="flex flex-col items-center gap-1 text-primary">
<span class="material-symbols-outlined" data-icon="dashboard" style="font-variation-settings: 'FILL' 1;">dashboard</span>
<span class="text-[10px] font-semibold">Home</span>
</button>
<button class="flex flex-col items-center gap-1 text-on-surface-variant">
<span class="material-symbols-outlined" data-icon="view_kanban">view_kanban</span>
<span class="text-[10px]">Board</span>
</button>
<button class="flex flex-col items-center gap-1 text-on-surface-variant">
<span class="material-symbols-outlined" data-icon="priority_high">priority_high</span>
<span class="text-[10px]">Conflicts</span>
</button>
<button class="flex flex-col items-center gap-1 text-on-surface-variant">
<span class="material-symbols-outlined" data-icon="settings">settings</span>
<span class="text-[10px]">Settings</span>
</button>
</div>
</body></html>`;
export default html;