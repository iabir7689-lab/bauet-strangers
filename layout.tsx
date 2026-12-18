import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BAUET Strangers",
  description: "Meet your campus, anonymously.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}