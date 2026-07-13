import { useState } from "react";
import { useLocation } from "wouter";
import { Trash2, ShieldCheck, Info, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConversations } from "@/context/ConversationsContext";
import { toast } from "sonner";

export default function Settings() {
  const [, setLocation] = useLocation();
  const { conversations, deleteConversation } = useConversations();
  const [confirming, setConfirming] = useState(false);

  const handleClearAll = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    const ids = conversations.map((c) => c.id);
    ids.forEach(deleteConversation);
    setConfirming(false);
    toast.success("All conversations cleared");
    setLocation("/");
  };

  return (
    <div className="max-w-xl mx-auto px-6 py-10 space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your NeuralChat preferences.</p>
      </div>

      {/* Data & Privacy */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" />
          Data &amp; Privacy
        </div>
        <div className="rounded-xl border bg-card divide-y">
          <div className="flex items-center justify-between px-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-foreground">Storage location</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                All conversations are stored exclusively in your browser's localStorage. Nothing is sent to any server.
              </p>
            </div>
            <span className="text-xs bg-green-500/10 text-green-600 border border-green-200 rounded-full px-2.5 py-0.5 font-medium shrink-0 ml-4">
              Local only
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-foreground">Conversations stored</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {conversations.length === 0
                  ? "No conversations yet."
                  : `${conversations.length} conversation${conversations.length === 1 ? "" : "s"} in this browser.`}
              </p>
            </div>
          </div>
          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Clear all conversations</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Permanently deletes all chats from this browser. Cannot be undone.
                </p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              {confirming ? (
                <>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleClearAll}
                    disabled={conversations.length === 0}
                  >
                    <Trash2 className="mr-2 h-3.5 w-3.5" />
                    Yes, delete all
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/5"
                  onClick={handleClearAll}
                  disabled={conversations.length === 0}
                >
                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                  Clear all conversations
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          <Info className="h-3.5 w-3.5" />
          About
        </div>
        <div className="rounded-xl border bg-card divide-y">
          <div className="flex items-center justify-between px-4 py-3.5">
            <p className="text-sm font-medium text-foreground">NeuralChat AI</p>
            <span className="text-xs text-muted-foreground">v1.0.0</span>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5 cursor-pointer hover:bg-accent/40 transition-colors" onClick={() => setLocation("/personalities")}>
            <p className="text-sm text-foreground">View AI Personalities</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex items-center justify-between px-4 py-3.5 cursor-pointer hover:bg-accent/40 transition-colors" onClick={() => setLocation("/stats")}>
            <p className="text-sm text-foreground">Chat Statistics</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </section>
    </div>
  );
}
