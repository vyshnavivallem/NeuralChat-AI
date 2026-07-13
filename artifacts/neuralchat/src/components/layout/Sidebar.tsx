import { useState, useRef, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import {
  Plus,
  Search,
  Settings,
  Pin,
  PinOff,
  Pencil,
  Trash2,
  MoreHorizontal,
  Bot,
  Check,
  X,
  BarChart2,
  Users,
} from "lucide-react";
import { useConversations, type LocalConversation } from "@/context/ConversationsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type DateBucket = "pinned" | "today" | "yesterday" | "week" | "older";

function getDateBucket(conv: LocalConversation): DateBucket {
  if (conv.isPinned) return "pinned";
  const date = new Date(conv.updatedAt);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart.getTime() - 86_400_000);
  const weekStart = new Date(todayStart.getTime() - 7 * 86_400_000);
  if (date >= todayStart) return "today";
  if (date >= yesterdayStart) return "yesterday";
  if (date >= weekStart) return "week";
  return "older";
}

const BUCKET_LABELS: Record<DateBucket, string> = {
  pinned: "Pinned",
  today: "Today",
  yesterday: "Yesterday",
  week: "Previous 7 Days",
  older: "Older",
};

const BUCKET_ORDER: DateBucket[] = ["pinned", "today", "yesterday", "week", "older"];

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const { conversations, updateConversation, deleteConversation, pinConversation, unpinConversation } =
    useConversations();

  const [query, setQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  const activeConvId = new URLSearchParams(search).get("c");

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(query.toLowerCase()),
  );

  const sorted = [...filtered].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const grouped = sorted.reduce<Partial<Record<DateBucket, LocalConversation[]>>>((acc, conv) => {
    const bucket = getDateBucket(conv);
    (acc[bucket] ??= []).push(conv);
    return acc;
  }, {});

  const commitRename = (id: string) => {
    if (renameValue.trim()) updateConversation(id, { title: renameValue.trim() });
    setRenamingId(null);
  };

  const startRename = (conv: LocalConversation) => {
    setRenamingId(conv.id);
    setRenameValue(conv.title);
  };

  const handleDelete = (id: string) => {
    deleteConversation(id);
    if (activeConvId === id) setLocation("/");
  };

  const isHome = location === "/" && !search;
  const isNew = new URLSearchParams(search).has("new");

  return (
    <div className="w-64 bg-sidebar flex flex-col h-[100dvh] border-r border-sidebar-border shrink-0">
      {/* Logo */}
      <div className="px-4 py-3.5 flex items-center gap-2.5 border-b border-sidebar-border">
        <Bot className="h-5 w-5 text-primary shrink-0" />
        <span className="text-base font-bold text-sidebar-foreground tracking-tight">NeuralChat AI</span>
      </div>

      {/* New Chat button */}
      <div className="px-3 pt-3 pb-1.5">
        <Button
          className={`w-full justify-start gap-2 rounded-lg transition-colors ${
            isNew
              ? "bg-primary text-primary-foreground"
              : "bg-primary/90 text-primary-foreground hover:bg-primary"
          }`}
          onClick={() => setLocation("/?new")}
        >
          <Plus className="h-4 w-4 shrink-0" />
          New Chat
        </Button>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats…"
            className="pl-8 h-8 text-sm bg-muted/40 border-transparent focus-visible:border-input rounded-lg"
          />
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto px-2 space-y-3 pb-2">
        {conversations.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center px-2 py-8 leading-relaxed">
            No chats yet.
            <br />
            Click <strong>+ New Chat</strong> to get started.
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center px-2 py-8">
            No chats match your search.
          </p>
        ) : (
          BUCKET_ORDER.map((bucket) => {
            const items = grouped[bucket];
            if (!items?.length) return null;
            return (
              <div key={bucket}>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest px-2 py-1.5">
                  {BUCKET_LABELS[bucket]}
                </p>
                <div className="space-y-0.5">
                  {items.map((conv) => {
                    const isActive = conv.id === activeConvId;
                    const isRenaming = renamingId === conv.id;
                    return (
                      <div
                        key={conv.id}
                        className={`group relative flex items-center rounded-lg px-2 py-2 cursor-pointer text-sm select-none transition-colors ${
                          isActive
                            ? "bg-accent text-accent-foreground"
                            : "text-sidebar-foreground hover:bg-accent/50"
                        }`}
                        onClick={() => !isRenaming && setLocation(`/?c=${conv.id}`)}
                      >
                        {isRenaming ? (
                          <form
                            className="flex-1 flex items-center gap-1 min-w-0"
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitRename(conv.id);
                            }}
                          >
                            <Input
                              ref={renameInputRef}
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onBlur={() => commitRename(conv.id)}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") setRenamingId(null);
                                e.stopPropagation();
                              }}
                              className="h-6 text-sm py-0 px-1 flex-1 min-w-0"
                              onClick={(e) => e.stopPropagation()}
                            />
                            <button
                              type="submit"
                              className="shrink-0 text-green-500 hover:text-green-600"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              className="shrink-0 text-destructive hover:text-destructive/80"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRenamingId(null);
                              }}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        ) : (
                          <>
                            {conv.isPinned && (
                              <Pin className="h-3 w-3 text-primary mr-1.5 shrink-0 opacity-60" />
                            )}
                            <span className="flex-1 truncate min-w-0 leading-snug">{conv.title || "Untitled"}</span>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  className="opacity-0 group-hover:opacity-100 shrink-0 p-0.5 rounded hover:bg-background/50 transition-opacity ml-1"
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label="Conversation options"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    startRename(conv);
                                  }}
                                >
                                  <Pencil className="mr-2 h-3.5 w-3.5" />
                                  Rename
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    conv.isPinned ? unpinConversation(conv.id) : pinConversation(conv.id);
                                  }}
                                >
                                  {conv.isPinned ? (
                                    <>
                                      <PinOff className="mr-2 h-3.5 w-3.5" />
                                      Unpin
                                    </>
                                  ) : (
                                    <>
                                      <Pin className="mr-2 h-3.5 w-3.5" />
                                      Pin
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(conv.id);
                                  }}
                                >
                                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom nav */}
      <div className="border-t border-sidebar-border px-2 pt-2 pb-3 space-y-0.5">
        <Button
          variant="ghost"
          size="sm"
          className={`w-full justify-start text-sm font-normal text-sidebar-foreground hover:bg-accent/50 ${location === "/personalities" ? "bg-accent/50" : ""}`}
          onClick={() => setLocation("/personalities")}
        >
          <Users className="mr-2 h-4 w-4" />
          Personalities
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={`w-full justify-start text-sm font-normal text-sidebar-foreground hover:bg-accent/50 ${location === "/stats" ? "bg-accent/50" : ""}`}
          onClick={() => setLocation("/stats")}
        >
          <BarChart2 className="mr-2 h-4 w-4" />
          Stats
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-sm font-normal text-sidebar-foreground hover:bg-accent/50"
          onClick={() => setLocation("/settings")}
        >
          <Settings className="mr-2 h-4 w-4" />
          Settings
        </Button>

        {/* User / profile */}
        <div className="flex items-center gap-2.5 px-2 pt-2 mt-1 border-t border-sidebar-border/50">
          <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center text-primary font-bold text-xs shrink-0">
            G
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground leading-none">Guest</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Local session</p>
          </div>
        </div>
      </div>
    </div>
  );
}
