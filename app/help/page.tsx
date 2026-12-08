import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HelpChat } from "@/components/HelpChat";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Help · WYD?" };

// Public help assistant: answers questions about WYD? from the help knowledge base in Pinecone.
export default function HelpPage() {
  return (
    <main className="mx-auto flex h-dvh w-full max-w-[480px] flex-col px-5 pt-6">
      <div className="grid grid-cols-[44px_1fr_44px] items-center">
        <Link href="/" className="inline-flex size-11 items-center justify-center rounded-full text-ink" aria-label="Back">
          <ArrowLeft size={22} />
        </Link>
        <Logo className="mx-auto h-6 w-auto text-ink" spark />
        <span />
      </div>
      <HelpChat />
    </main>
  );
}
