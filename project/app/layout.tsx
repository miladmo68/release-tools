import "@fontsource/dm-serif-display/latin-400";
import "@fontsource/plus-jakarta-sans/latin-400";
import "@fontsource/plus-jakarta-sans/latin-500";
import "@fontsource/plus-jakarta-sans/latin-600";
import "@fontsource/plus-jakarta-sans/latin-700";
import "./globals.css";
import "./responsive.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Fieldnote — A better everyday rhythm for pets",
  description: "An interactive, fictional companion care notebook for shaping an everyday routine."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
