import type { Metadata } from "next";
import { ThemeBuilder } from "@/components/themes/theme-builder";

export const metadata: Metadata = {
  title: "Theme builder",
  description:
    "Make a Gridly theme: start from a preset, change the accent, greys, header, density and corners on a real grid in light and dark mode, check the contrast and copy the CSS.",
};

export default function ThemesPage() {
  return (
    <div className="theme-page">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-2 p-2 pt-(--header-height) sm:p-3 sm:pt-(--header-height)">
        <ThemeBuilder />
      </div>
    </div>
  );
}
