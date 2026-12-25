import { ShoppingAssistant } from "@/components/assistant/shopping-assistant.jsx";

export const metadata = {
  title: "AI Shopping Assistant | Bechedaw",
  description: "Ask about real Bechedaw marketplace listings with AI-powered recommendations.",
};

export default function AssistantPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">AI Shopping Assistant</h1>
        <p className="text-sm text-muted-foreground">
          Describe what you want to buy and get grounded recommendations from approved listings.
        </p>
      </div>
      <ShoppingAssistant />
    </main>
  );
}
