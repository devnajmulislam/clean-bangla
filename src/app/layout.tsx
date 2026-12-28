import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WasteAssistantWidget } from "@/components/ai/WasteAssistantWidget";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import type { NavbarUser } from "@/lib/navbar-user";
import { getServerSession } from "@/lib/session";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "CleanBangla",
  title: {
    default: "CleanBangla — Clean City • Green Bangladesh",
    template: "%s | CleanBangla",
  },
  description:
    "Clean City • Green Bangladesh — Smart Waste Collection & Recycling Platform.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getServerSession();
  const userRecord = session?.user as Record<string, unknown> | undefined;

  const initialUser: NavbarUser | null = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role:
          typeof userRecord?.role === "string" ? userRecord.role : "CUSTOMER",
        image:
          typeof session.user.image === "string" ? session.user.image : null,
      }
    : null;

  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col font-sans overflow-x-clip">
        <ThemeProvider>
          <Navbar initialUser={initialUser} />
          <div className="flex-1 flex flex-col min-w-0">{children}</div>
          <Footer />
          <WasteAssistantWidget />
        </ThemeProvider>
      </body>
    </html>
  );
}
