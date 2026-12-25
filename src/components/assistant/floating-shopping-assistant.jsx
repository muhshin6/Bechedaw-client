"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ShoppingAssistant } from "@/components/assistant/shopping-assistant.jsx";
import { Button } from "@/components/ui/button.jsx";

export function FloatingShoppingAssistant() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  if (pathname === "/assistant") return null;

  return (
    <aside className="fixed right-4 bottom-4 z-[60] flex flex-col items-end sm:right-6 sm:bottom-6">
      {open ? (
        <div className="mb-3 origin-bottom-right animate-in fade-in slide-in-from-bottom-2 duration-200">
          <ShoppingAssistant compact onClose={() => setOpen(false)} />
        </div>
      ) : null}
      <Button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={open ? "floating-shopping-assistant" : undefined}
        aria-label={open ? "Close assistant" : "Open assistant"}
        className="h-14 rounded-full bg-primary px-5 text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] hover:bg-primary-hover"
      >
        <MessageCircle className="size-5" />
        Need a hand?
      </Button>
    </aside>
  );
}
