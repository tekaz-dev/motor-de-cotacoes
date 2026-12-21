import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Farolux · Cotador", template: "%s · Farolux" },
  description: "Motor de cotações da Farolux Proteção Veicular",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#04080F", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR" className="dark"><body>{children}</body></html>;
}
