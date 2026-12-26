import type { Metadata } from "next";
import { Navbar, type NavbarUser } from "@/components/layout/Navbar";
import { getServerSession } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CleanBangla",
    template: "%s | CleanBangla",
  },
  description:
    "CleanBangla — Smart Waste Collection & Recycling Platform.",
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
      }
    : null;

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        <Navbar initialUser={initialUser} />
        {children}
      </body>
    </html>
  );
}
