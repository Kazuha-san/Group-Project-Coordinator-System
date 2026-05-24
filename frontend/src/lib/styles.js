// Shared design tokens
// Import and use these instead of writing Tailwind classes from memory
// If you want to change a color or style — change it here only

export const styles = {
  // Cards
  card: "bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-4",
  cardHover: "bg-white rounded-xl border border-[#c7c4d8] shadow-sm p-4 hover:shadow-md transition-shadow cursor-pointer",

  // Buttons
  button: {
    primary:   "bg-[#3525cd] text-white rounded-lg px-4 py-2 text-sm font-semibold hover:bg-[#4f46e5] transition-colors disabled:opacity-50 shadow-sm",
    secondary: "bg-white border border-[#c7c4d8] text-[#464555] rounded-lg px-4 py-2 text-sm font-medium hover:bg-[#f2f3ff] transition-colors",
    danger:    "bg-[#ffdad6] text-[#93000a] border border-[#ffb4ab] rounded-lg px-4 py-2 text-sm font-medium hover:bg-[#ffc2bb] transition-colors",
    ghost:     "text-[#464555] hover:text-[#131b2e] hover:bg-[#f2f3ff] rounded-lg px-3 py-2 text-sm transition-colors",
  },

  // Badges — role
  badge: {
    leader: "bg-[#a44100] text-[#ffd2be] text-xs font-bold px-2.5 py-0.5 rounded-md",
    member: "bg-[#dae2fd] text-[#464555] text-xs font-bold px-2.5 py-0.5 rounded-md",
  },

  // Badges — task status
  status: {
    todo:        "bg-[#dae2fd] text-[#464555] text-xs font-bold px-2.5 py-0.5 rounded-full",
    in_progress: "bg-[#e2dfff] text-[#3323cc] text-xs font-bold px-2.5 py-0.5 rounded-full",
    done:        "bg-[#d5e3fc] text-[#57657a] text-xs font-bold px-2.5 py-0.5 rounded-full",
  },

  // Badges — conflict severity
  severity: {
    minor:   "bg-[#ffdbcc] text-[#7b2f00] text-xs font-bold px-2.5 py-0.5 rounded-full",
    serious: "bg-[#ffdad6] text-[#93000a] text-xs font-bold px-2.5 py-0.5 rounded-full",
  },

  // Badges — conflict status
  conflictStatus: {
    open:          "bg-[#ffdad6] text-[#93000a] text-xs font-bold px-2.5 py-0.5 rounded-full",
    in_discussion: "bg-[#ffdbcc] text-[#7b2f00] text-xs font-bold px-2.5 py-0.5 rounded-full",
    resolved:      "bg-[#d5e3fc] text-[#57657a] text-xs font-bold px-2.5 py-0.5 rounded-full",
  },

  // Form inputs
  input:    "w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] bg-[#faf8ff] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] transition-all placeholder:text-[#777587]",
  textarea: "w-full border border-[#c7c4d8] rounded-lg px-4 py-2.5 text-sm text-[#131b2e] bg-[#faf8ff] focus:outline-none focus:border-[#3525cd] focus:ring-1 focus:ring-[#3525cd] transition-all resize-none placeholder:text-[#777587]",
  label:    "block text-sm font-medium text-[#515f74] mb-1.5",

  // Modals
  modalOverlay: "fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4",
  modalCard:    "bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md relative",

  // Page layout
  page:     "min-h-screen bg-[#faf8ff]",
  section:  "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8",

  // AI / assistant panels
  aiPanel:  "bg-[#eaedff] border border-[#c3c0ff] rounded-xl p-4",
  aiLabel:  "text-xs font-bold text-[#3525cd] uppercase tracking-wide mb-2",
}
