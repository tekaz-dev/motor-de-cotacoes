import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Faro · Cotador", template: "%s · Faro" },
  description: "Motor de cotações da Faro Proteção Veicular",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#0F1B2D", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
