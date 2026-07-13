import { useLocation, useSearch } from "wouter";
import { useEffect, useRef, useState, useCallback } from "react";
import { useListPersonalities } from "@workspace/api-client-react";
import { useConversations, type PersonalityId, type LocalMessage } from "@/context/ConversationsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Send,
  Bot,
  User,
  Trash2,
  Edit2,
  MoreVertical,
  Check,
  X,
  GraduationCap,
  Code,
  Smile,
  Pin,
  PinOff,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

async function getAIReply(
  personality: string,
  history: { role: string; content: string }[],
  content: string,
): Promise<string> {
  const res = await fetch("/api/chat/message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ personality, history, content }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Request failed");
  }
  const data = (await res.json()) as { content: string };
  return data.content;
}

export default function Home() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const convId = params.get("c");
  const isNew = params.has("new");

  if (convId) return <ChatArea convId={convId} key={convId} />;
  if (isNew) return <NewChatArea />;
  return <EmptyState />;
}

// ── Personality metadata ──────────────────────────────────────────────────────

const PERSONALITY_META: Record<
  PersonalityId,
  { label: string; tagline: string; icon: React.ReactNode; color: string }
> = {
  teacher: {
    label: "Teacher",
    tagline: "Patient guide for learners",
    icon: <GraduationCap className="h-6 w-6" />,
    color: "bg-blue-500/10 text-blue-600 border-blue-200",
  },
  friend: {
    label: "Friend",
    tagline: "Warm and casual companion",
    icon: <Smile className="h-6 w-6" />,
    color: "bg-green-500/10 text-green-600 border-green-200",
  },
  coder: {
    label: "Coder",
    tagline: "Precise pair programmer",
    icon: <Code className="h-6 w-6" />,
    color: "bg-violet-500/10 text-violet-600 border-violet-200",
  },
};

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
  const [, setLocation] = useLocation();
  return (
    <div className="flex flex-col items-center justify-center h-full space-y-6 text-center p-8 animate-in fade-in zoom-in duration-700">
      <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-4">
        <Bot className="w-12 h-12 text-primary" />
      </div>
      <h2 className="text-4xl font-extrabold tracking-tight text-foreground">Welcome to NeuralChat</h2>
      <p className="text-xl text-muted-foreground max-w-md leading-relaxed">
        Your personal space to think, learn, and converse with tailored AI personalities.
      </p>
      <Button
        size="lg"
        onClick={() => setLocation("/?new")}
        className="mt-8 rounded-full px-8 h-12 text-lg"
      >
        Start a New Chat
      </Button>
    </div>
  );
}

// ── New chat area (personality picker + composer) ─────────────────────────────

function NewChatArea() {
  const [, setLocation] = useLocation();
  const { createConversation, addMessage } = useConversations();
  const [selectedPersonality, setSelectedPersonality] = useState<PersonalityId>("friend");
  const [input, setInput] = useState("");
  const [isPending, setIsPending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isPending) return;
    const content = input.trim();
    setIsPending(true);
    setInput("");

    const title = content.length > 60 ? `${content.slice(0, 60).trim()}…` : content;
    const conv = createConversation(selectedPersonality, title);
    addMessage(conv.id, "user", content);

    try {
      const reply = await getAIReply(selectedPersonality, [], content);
      addMessage(conv.id, "assistant", reply);
    } catch {
      toast.error("Failed to get a reply — please try again.");
    } finally {
      setLocation(`/?c=${conv.id}`);
    }
  };

  const meta = PERSONALITY_META[selectedPersonality];

  return (
    <div className="flex flex-col h-full items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="w-full max-w-2xl space-y-8">
        {/* Heading */}
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-foreground">New Chat</h2>
          <p className="text-muted-foreground text-sm">Choose a personality, then type your first message.</p>
        </div>

        {/* Personality selector */}
        <div className="grid grid-cols-3 gap-3">
          {(Object.entries(PERSONALITY_META) as [PersonalityId, typeof PERSONALITY_META[PersonalityId]][]).map(
            ([id, m]) => (
              <button
                key={id}
                onClick={() => setSelectedPersonality(id)}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition-all ${
                  selectedPersonality === id
                    ? `${m.color} border-current shadow-sm scale-[1.02]`
                    : "border-border bg-card hover:bg-accent/40 text-muted-foreground"
                }`}
              >
                {m.icon}
                <span className="text-sm font-semibold">{m.label}</span>
                <span className="text-[11px] leading-tight opacity-70">{m.tagline}</span>
              </button>
            ),
          )}
        </div>

        {/* Composer */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 200) + "px";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Message ${meta.label}… (Shift+Enter for newline)`}
            className="w-full pr-14 py-4 pl-6 rounded-3xl shadow-md bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none min-h-[56px] max-h-[200px] text-base"
            disabled={isPending}
            rows={1}
          />
          <Button
            size="icon"
            className="absolute right-2 bottom-2 h-10 w-10 rounded-full"
            onClick={handleSend}
            disabled={!input.trim() || isPending}
          >
            {isPending ? (
              <span className="flex gap-0.5 items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-.3s]" />
              </span>
            ) : (
              <Send className="h-4 w-4 ml-0.5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Chat area (existing conversation) ────────────────────────────────────────

function ChatArea({ convId }: { convId: string }) {
  const { getConversation, updateConversation, deleteConversation, addMessage, pinMessage, unpinMessage } = useConversations();
  const { data: personalities } = useListPersonalities();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [, setLocation] = useLocation();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [pinnedExpanded, setPinnedExpanded] = useState(true);

  const conversation = getConversation(convId);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages.length, isPending, scrollToBottom]);

  const handleSend = async () => {
    if (!input.trim() || isPending || !conversation) return;
    const content = input.trim();
    setInput("");
    setIsPending(true);

    addMessage(convId, "user", content);

    try {
      const reply = await getAIReply(
        conversation.personality,
        conversation.messages.map((m) => ({ role: m.role, content: m.content })),
        content,
      );
      addMessage(convId, "assistant", reply);
    } catch {
      toast.error("Failed to get a reply — please try again.");
    } finally {
      setIsPending(false);
    }
  };

  const handleDelete = () => {
    deleteConversation(convId);
    setLocation("/");
    toast.success("Conversation deleted");
  };

  const saveTitle = () => {
    if (editTitle.trim()) updateConversation(convId, { title: editTitle.trim() });
    setIsEditingTitle(false);
  };

  if (!conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
        <Bot className="w-12 h-12 opacity-30" />
        <p>Conversation not found.</p>
        <Button variant="ghost" onClick={() => setLocation("/")}>
          Go home
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b bg-background/80 backdrop-blur-md sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          {isEditingTitle ? (
            <div className="flex items-center gap-2">
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveTitle()}
                className="h-8 w-64"
                autoFocus
              />
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={saveTitle}>
                <Check className="h-4 w-4 text-green-600" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setIsEditingTitle(false)}
              >
                <X className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ) : (
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2 group">
              {conversation.title || "Untitled"}
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => {
                  setEditTitle(conversation.title || "");
                  setIsEditingTitle(true);
                }}
              >
                <Edit2 className="h-3 w-3" />
              </Button>
            </h2>
          )}

          <Select
            value={conversation.personality}
            onValueChange={(val) => updateConversation(convId, { personality: val as PersonalityId })}
          >
            <SelectTrigger className="h-7 border-none bg-primary/10 hover:bg-primary/20 text-primary text-xs uppercase tracking-wider font-bold rounded-full px-3 w-auto gap-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {personalities?.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                setEditTitle(conversation.title || "");
                setIsEditingTitle(true);
              }}
            >
              <Edit2 className="mr-2 h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Pinned messages banner */}
      {conversation.messages.some((m) => m.isPinned) && (
        <div className="border-b bg-amber-50/60 dark:bg-amber-950/20">
          <button
            className="w-full flex items-center gap-2 px-5 py-2 text-sm font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-100/50 transition-colors"
            onClick={() => setPinnedExpanded((v) => !v)}
          >
            <Pin className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 text-left">
              {conversation.messages.filter((m) => m.isPinned).length} pinned{" "}
              {conversation.messages.filter((m) => m.isPinned).length === 1 ? "message" : "messages"}
            </span>
            {pinnedExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {pinnedExpanded && (
            <div className="px-5 pb-3 space-y-2">
              {conversation.messages
                .filter((m) => m.isPinned)
                .map((m) => (
                  <div key={m.id} className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300">
                    <span className="mt-0.5 text-amber-500">
                      {m.role === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                    </span>
                    <p className="flex-1 line-clamp-2 leading-snug">{m.content}</p>
                    <button
                      onClick={() => unpinMessage(convId, m.id)}
                      className="shrink-0 text-amber-500 hover:text-amber-700 transition-colors mt-0.5"
                      title="Unpin"
                    >
                      <PinOff className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 pb-32" ref={scrollRef}>
        <AnimatePresence initial={false}>
          {conversation.messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex flex-col items-center justify-center text-muted-foreground pb-20"
            >
              <Bot className="w-12 h-12 mb-4 opacity-50" />
              <p>Say hello to your {conversation.personality} companion!</p>
            </motion.div>
          )}

          {conversation.messages.map((msg: LocalMessage) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`group flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm mt-1 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border text-muted-foreground"
                }`}
              >
                {msg.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>

              <div className={`flex flex-col gap-1 max-w-[80%] ${msg.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`relative rounded-3xl px-5 py-3.5 shadow-sm text-base ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-card border text-card-foreground rounded-tl-sm"
                  } ${msg.isPinned ? "ring-2 ring-amber-400/50" : ""}`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                </div>

                {/* Pin action */}
                <button
                  onClick={() => msg.isPinned ? unpinMessage(convId, msg.id) : pinMessage(convId, msg.id)}
                  className={`flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full transition-all ${
                    msg.isPinned
                      ? "text-amber-600 bg-amber-100/70 dark:bg-amber-950/40 opacity-100"
                      : "text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent/60"
                  }`}
                  title={msg.isPinned ? "Unpin message" : "Pin message"}
                >
                  {msg.isPinned ? (
                    <><PinOff className="h-3 w-3" /> Unpin</>
                  ) : (
                    <><Pin className="h-3 w-3" /> Pin</>
                  )}
                </button>
              </div>
            </motion.div>
          ))}

          {isPending && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4"
            >
              <div className="w-8 h-8 rounded-full bg-card border flex items-center justify-center shrink-0 mt-1 text-muted-foreground">
                <Bot className="w-5 h-5" />
              </div>
              <div className="max-w-[80%] rounded-3xl px-6 py-4 bg-card border rounded-tl-sm flex items-center gap-2 h-[52px]">
                <span className="w-2 h-2 rounded-full bg-primary/40 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-primary/40 animate-bounce [animation-delay:-.2s]" />
                <span className="w-2 h-2 rounded-full bg-primary/40 animate-bounce [animation-delay:-.4s]" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Composer */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pt-12">
        <div className="max-w-4xl mx-auto relative flex items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Message ${conversation.personality}… (Shift+Enter for newline)`}
            className="w-full pr-14 py-4 pl-6 rounded-3xl shadow-lg bg-card border border-card-border focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none min-h-[56px] max-h-[200px] text-base"
            disabled={isPending}
            rows={1}
            ref={(el) => {
              if (el) {
                el.style.height = "auto";
                el.style.height = Math.min(el.scrollHeight, 200) + "px";
              }
            }}
          />
          <Button
            size="icon"
            className="absolute right-2 bottom-2 h-10 w-10 rounded-full bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
            onClick={handleSend}
            disabled={!input.trim() || isPending}
          >
            <Send className="h-4 w-4 ml-0.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
