// Design tokens mirrored from frontend/src/index.css so the app and the website look like one product.
// One accent (brand violet); neutrals carry the weight; status colours are emerald / amber / rose.

export const color = {
  brand50: "#f4f3ff",
  brand100: "#ebe9fe",
  brand200: "#d9d6fe",
  brand300: "#bcb5fd",
  brand400: "#9b8cfa",
  brand500: "#7c66f5",
  brand600: "#6547e9",
  brand700: "#5535d0",
  brand800: "#462ca9",
  brand900: "#3b2887",

  ink: "#18181b",
  paper: "#f8f8fa",
  white: "#ffffff",

  stone50: "#fafaf9",
  stone100: "#f5f5f4",
  stone200: "#e7e5e4",
  stone300: "#d6d3d1",
  stone400: "#a8a29e",
  stone500: "#78716c",
  stone600: "#57534e",
  stone700: "#44403c",

  emerald50: "#ecfdf5",
  emerald100: "#d1fae5",
  emerald200: "#a7f3d0",
  emerald300: "#6ee7b7",
  emerald500: "#10b981",
  emerald600: "#059669",
  emerald700: "#047857",
  emerald900: "#064e3b",

  amber50: "#fffbeb",
  amber100: "#fef3c7",
  amber200: "#fde68a",
  amber400: "#fbbf24",
  amber500: "#f59e0b",
  amber600: "#d97706",
  amber700: "#b45309",
  amber800: "#92400e",

  rose50: "#fff1f2",
  rose100: "#ffe4e6",
  rose200: "#fecdd3",
  rose400: "#fb7185",
  rose500: "#f43f5e",
  rose600: "#e11d48",
  rose700: "#be123c",
  rose900: "#881337",

  orange100: "#ffedd5",
  orange300: "#fdba74",
  orange400: "#fb923c",
  orange500: "#f97316",
  orange700: "#c2410c",

  sky100: "#e0f2fe",
  sky200: "#bae6fd",
  sky700: "#0369a1",
} as const;

export const font = {
  sans: "Inter_400Regular",
  sansMedium: "Inter_500Medium",
  sansSemibold: "Inter_600SemiBold",
  sansBold: "Inter_700Bold",
  display: "PlusJakartaSans_700Bold",
  displaySemibold: "PlusJakartaSans_600SemiBold",
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, full: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const shadow = {
  soft: { shadowColor: color.ink, shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  lift: { shadowColor: color.ink, shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  pop: { shadowColor: color.ink, shadowOpacity: 0.28, shadowRadius: 30, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
} as const;

export type Tone = "stone" | "amber" | "rose" | "brand" | "emerald";
export const toneColors: Record<Tone, { bg: string; fg: string; ring: string; dot: string }> = {
  stone: { bg: color.stone100, fg: color.stone700, ring: color.stone200, dot: color.stone400 },
  amber: { bg: color.amber50, fg: color.amber800, ring: color.amber200, dot: color.amber500 },
  rose: { bg: color.rose50, fg: color.rose700, ring: color.rose200, dot: color.rose500 },
  brand: { bg: color.brand50, fg: color.brand700, ring: color.brand200, dot: color.brand500 },
  emerald: { bg: color.emerald50, fg: color.emerald700, ring: color.emerald200, dot: color.emerald500 },
};
