import type { Metadata, Viewport } from "next";
import { brand } from "../config/brand";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import "./refined.css";
import "./phone-shell.css";
export const metadata: Metadata = {
  title: `${brand.name} · ${brand.descriptor}`,
  description: "通过熟人和社区认识平台，按实际工作条件寻找适合自己的短期工作。",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: brand.name, statusBarStyle: "default" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: brand.themeColor,
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={brand.locale}>
      <body>{children}</body>
    </html>
  );
}
