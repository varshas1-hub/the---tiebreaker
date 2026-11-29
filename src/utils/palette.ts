export interface OptionColorTheme {
  name: string;
  hex: string;
  lightHex: string;
  borderClass: string;
  textClass: string;
  bgSoftClass: string;
  barClass: string;
}

export const OPTION_PALETTE: OptionColorTheme[] = [
  {
    name: "Cobalt",
    hex: "#1D4ED8",
    lightHex: "#EFF6FF",
    borderClass: "border-blue-600",
    textClass: "text-blue-800",
    bgSoftClass: "bg-blue-50/60",
    barClass: "bg-blue-600",
  },
  {
    name: "Teal",
    hex: "#0F766E",
    lightHex: "#F0FDFA",
    borderClass: "border-teal-600",
    textClass: "text-teal-800",
    bgSoftClass: "bg-teal-50/60",
    barClass: "bg-teal-600",
  },
  {
    name: "Amber",
    hex: "#B45309",
    lightHex: "#FFFBEB",
    borderClass: "border-amber-600",
    textClass: "text-amber-800",
    bgSoftClass: "bg-amber-50/60",
    barClass: "bg-amber-600",
  },
  {
    name: "Violet",
    hex: "#6D28D9",
    lightHex: "#F5F3FF",
    borderClass: "border-violet-600",
    textClass: "text-violet-800",
    bgSoftClass: "bg-violet-50/60",
    barClass: "bg-violet-600",
  },
];

export function getOptionColor(index: number): OptionColorTheme {
  return OPTION_PALETTE[index % OPTION_PALETTE.length];
}
