import {AppViewport} from "../components/shared/useAppViewport";
import type { Metadata, Viewport } from "next";
import AppearanceMonitor from "../components/navigation/AppearanceMonitor";
import { firstPaint } from "../components/navigation/appearance";
import PwaManager from "../components/PwaManager";
import "./globals.css";
import "./account.css";
import "./mobile-ux.css";
import "./agenda.css";
import "./material.css";
import "./card-editor.css";
import "./table-cards.css";
import "./study-tools.css";
import "./card-context.css";
import "./appearance.css";
import "./keyboard.css";
export const metadata: Metadata = {
  title: "OpoGC",
  description: "Organiza, estudia y repasa tu oposición",
  applicationName: "OpoGC",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "OpoGC" },
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#285943" suppressHydrationWarning />
        <script dangerouslySetInnerHTML={{ __html: firstPaint }} />
      </head>
      <body>
        {children}
        <AppViewport />
        <AppearanceMonitor />
        <PwaManager />
      </body>
    </html>
  );
}
