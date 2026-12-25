import "./globals.css";
import { ThemeProvider } from "next-themes";
import { SessionProvider } from "@/components/auth/session-provider.jsx";
import { Navbar } from "@/components/layout/navbar.jsx";
import { Footer } from "@/components/layout/footer.jsx";
import { FloatingShoppingAssistant } from "@/components/assistant/floating-shopping-assistant.jsx";
import { Toaster } from "@/components/ui/sonner.jsx";

export const metadata = {
  title: "Bechedaw",
  description: "A Community buy and sell marketplace",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="min-h-screen">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <SessionProvider>
            <Navbar />
            {children}
            <Footer />
            <FloatingShoppingAssistant />
            <Toaster position="top-center" richColors />
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
