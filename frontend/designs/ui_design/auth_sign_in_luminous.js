const html = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>Nexus - Sign In</title>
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
                      "outline-variant": "#c7c4d7",
                      "tertiary-fixed-dim": "#fcd34d",
                      "on-surface": "#191c1e",
                      "on-secondary-fixed": "#002113",
                      "inverse-primary": "#c0c1ff",
                      "surface-container-lowest": "#ffffff",
                      "on-tertiary-fixed-variant": "#92400e",
                      "secondary-fixed-dim": "#4edea3",
                      "on-tertiary-fixed": "#78350f",
                      "on-tertiary-container": "#d97706",
                      "on-secondary": "#ffffff",
                      "surface-container": "#eceef0",
                      "secondary": "#006c49",
                      "outline": "#767586",
                      "primary-fixed": "#e1e0ff",
                      "surface-dim": "#d8dadc",
                      "on-primary-fixed-variant": "#2f2ebe",
                      "surface-variant": "#e0e3e5",
                      "on-background": "#191c1e",
                      "tertiary": "#e67e22",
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
                      "tertiary-fixed": "#fef3c7",
                      "surface-bright": "#f7f9fb",
                      "inverse-on-surface": "#eff1f3",
                      "primary-fixed-dim": "#c0c1ff",
                      "tertiary-container": "#fff4e5",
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
        .glass-panel {
            background: rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(241, 245, 249, 0.8);
            box-shadow: 0px 10px 30px rgba(0, 0, 0, 0.08);
        }
        .bg-pattern {
            background-color: #f7f9fb;
            background-image: radial-gradient(#e0e3e5 1px, transparent 1px);
            background-size: 24px 24px;
        }
    </style>
</head>
<body class="bg-pattern min-h-screen flex items-center justify-center p-margin-mobile md:p-margin-desktop text-on-surface font-body-md">
<div class="glass-panel w-full max-w-md rounded-xl p-8 flex flex-col gap-8 relative overflow-hidden">
<div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary"></div>
<div class="text-center">
<h1 class="font-headline-xl text-headline-xl text-on-surface mb-2 tracking-tight">Nexus</h1>
<p class="font-body-md text-body-md text-on-surface-variant">Welcome back to Nexus. Please enter your details.</p>
</div>
<form class="flex flex-col gap-6">
<div class="flex flex-col gap-4">
<div>
<label class="block font-label-md text-label-md text-on-surface-variant mb-2" for="email">Email</label>
<div class="relative">
<span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">mail</span>
<input class="w-full bg-surface-container-lowest border border-outline-variant rounded-lg py-3 pl-10 pr-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors" id="email" placeholder="Enter your email" type="email"/>
</div>
</div>
<div>
<label class="block font-label-md text-label-md text-on-surface-variant mb-2" for="password">Password</label>
<div class="relative">
<span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">lock</span>
<input class="w-full bg-surface-container-lowest border border-outline-variant rounded-lg py-3 pl-10 pr-4 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors" id="password" placeholder="••••••••" type="password"/>
</div>
</div>
</div>
<div class="flex items-center justify-between">
<label class="flex items-center gap-2 cursor-pointer">
<input class="rounded border-outline-variant text-primary focus:ring-primary" type="checkbox"/>
<span class="font-body-md text-body-md text-on-surface-variant">Remember me</span>
</label>
<a class="font-label-md text-label-md text-primary hover:text-primary-container transition-colors" href="#">Forgot password?</a>
</div>
<button class="w-full bg-gradient-to-r from-primary to-surface-tint text-on-primary font-label-md text-label-md py-3 rounded-lg hover:scale-[1.02] active:scale-[0.98] transition-transform shadow-md" type="submit">
                Sign In
            </button>
</form>
<div class="relative flex items-center justify-center">
<div class="absolute w-full border-t border-outline-variant/50"></div>
<span class="bg-surface-container-lowest px-4 font-label-md text-label-md text-on-surface-variant relative z-10 rounded-full">Or continue with</span>
</div>
<div class="flex gap-4">
<button class="flex-1 flex items-center justify-center gap-2 bg-surface-container-lowest border border-outline-variant/50 rounded-lg py-2.5 hover:bg-surface-container-low transition-colors">
<img alt="Google Logo" class="w-5 h-5" src="https://lh3.googleusercontent.com/aida-public/AB6AXuB6sYSo473uV47hTPWFabWGkxBrnHBn9DyVyzzwgskbZssWbglWQAhPqhF48K2I4MYmX7JkMrC8Vwukg1Y-ceG_eHuSzT5_7fn2MyRvEZ_HTbVR1Z_Md7ezn1BFYvCU7EPbyNEkyH9WpzolSIM5WwQK46rOXcO6qHtgTLlM2ldoGkTZchAQB8H6sQSJAOQdTVSP39FlpRuamgwQI4TTqisOWqyfjhYlaZ_E9D_J7hBaX_yknYlJHX7VkW-zHmSkT7F5z2ATVUhYkLDB"/>
<span class="font-label-md text-label-md text-on-surface">Google</span>
</button>
<button class="flex-1 flex items-center justify-center gap-2 bg-surface-container-lowest border border-outline-variant/50 rounded-lg py-2.5 hover:bg-surface-container-low transition-colors">
<span class="material-symbols-outlined text-on-surface text-[20px]">ios</span>
<span class="font-label-md text-label-md text-on-surface">Apple</span>
</button>
</div>
<div class="text-center mt-2">
<p class="font-body-md text-body-md text-on-surface-variant">Welcome back to Nexus. Please enter your details.</p>
</div>
</div>
</body></html>`;
export default html;