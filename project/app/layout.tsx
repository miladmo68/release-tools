import type { Metadata } from "next";
import "@fontsource/archivo-black/latin-400";
import "@fontsource/dm-sans/latin-400";
import "@fontsource/dm-sans/latin-600";
import "@fontsource/ibm-plex-mono/latin-400";
import "./globals.css";

export const metadata: Metadata = {
  title: "Axis Form — Build a better training week",
  description: "A fictional strength studio for composing a considered training week."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
