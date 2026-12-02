import "@fontsource-variable/hanken-grotesk";
import "@fontsource/instrument-serif";
import type { Metadata, Viewport } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SwiftIT",
    template: "%s | SwiftIT",
  },
  description:
    "Apply for jobs faster with an assistant that already knows your background.",
};

export const viewport: Viewport = {
  themeColor: "#0e1726",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
