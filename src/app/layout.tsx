import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "MergeConflict: The Game — Git Wars",
  description:
    "Real-time coding battles where merge conflicts are your weapons. 2 developers, 1 file, 0 chill.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 antialiased">
        <AuthProvider>
          {children}
          <Toaster 
            position="bottom-right"
            toastOptions={{
              className: 'bg-slate-900 text-white border border-slate-700',
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
