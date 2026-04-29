import { useLocation, useSearch } from "wouter";
import { useEffect, useRef, useState } from "react";
import { 
  useGetConversation, 
  useSendMessage, 
  useUpdateConversation,
  useDeleteConversation,
  useListPersonalities,
  getListConversationsQueryKey,
  getGetConversationQueryKey,
  getGetChatStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Send, Bot, User, Trash2, Edit2, MoreVertical, Check, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Home() {
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const convIdStr = searchParams.get("c");
  const convId = convIdStr ? parseInt(convIdStr, 10) : null;

  if (!convId) {
    return <EmptyState />;
  }

  return <ChatArea convId={convId} key={convId} />;
}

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
      <Button size="lg" onClick={() => setLocation("/personalities")} className="mt-8 rounded-full px-8 h-12 text-lg">
        Explore Personalities
      </Button>
    </div>
  );
}

function ChatArea({ convId }: { convId: number }) {
  const { data: conversation, isLoading } = useGetConversation(convId);
  const { data: personalities } = useListPersonalities();
  const sendMessage = useSendMessage();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [, setLocation] = useLocation();
  const deleteConversation = useDeleteConversation();
  const updateConversation = useUpdateConversation();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation?.messages, sendMessage.isPending]);

  const handleSend = () => {
    if (!input.trim() || sendMessage.isPending) return;
    
    const content = input;
    setInput("");

    sendMessage.mutate(
      { id: convId, data: { content } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) });
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetChatStatsQueryKey() });
        },
        onError: () => {
          toast.error("Failed to send message");
          setInput(content);
        }
      }
    );
  };

  const handleDelete = () => {
    deleteConversation.mutate(
      { id: convId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          setLocation("/");
          toast.success("Conversation deleted");
        }
      }
    );
  };

  const handleUpdatePersonality = (val: string) => {
    updateConversation.mutate(
      { id: convId, data: { personality: val as any } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) });
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          toast.success("Personality updated");
        }
      }
    );
  };

  const saveTitle = () => {
    if (!editTitle.trim()) {
      setIsEditingTitle(false);
      return;
    }
    updateConversation.mutate(
      { id: convId, data: { title: editTitle } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) });
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          setIsEditingTitle(false);
        }
      }
    );
  };

  if (isLoading || !conversation) {
    return (
      <div className="flex flex-col h-full p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-48 rounded-md" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <div className="flex-1 space-y-6 mt-8">
          <Skeleton className="h-20 w-3/4 max-w-lg rounded-2xl" />
          <Skeleton className="h-20 w-3/4 max-w-lg rounded-2xl ml-auto" />
        </div>
        <Skeleton className="h-14 w-full rounded-full" />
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
                onChange={e => setEditTitle(e.target.value)} 
                onKeyDown={e => e.key === 'Enter' && saveTitle()}
                className="h-8 w-64"
                autoFocus
              />
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={saveTitle}>
                <Check className="h-4 w-4 text-green-600" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsEditingTitle(false)}>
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

          <Select value={conversation.personality} onValueChange={handleUpdatePersonality} disabled={updateConversation.isPending}>
            <SelectTrigger className="h-7 border-none bg-primary/10 hover:bg-primary/20 text-primary text-xs uppercase tracking-wider font-bold rounded-full px-3 w-auto gap-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {personalities?.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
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
            <DropdownMenuItem onClick={() => {
              setEditTitle(conversation.title || "");
              setIsEditingTitle(true);
            }}>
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

          {conversation.messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm mt-1 ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border text-muted-foreground"}`}>
                {msg.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>
              <div className={`max-w-[80%] rounded-3xl px-5 py-3.5 shadow-sm text-base ${
                msg.role === "user" 
                  ? "bg-primary text-primary-foreground rounded-tr-sm" 
                  : "bg-card border text-card-foreground rounded-tl-sm"
              }`}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              </div>
            </motion.div>
          ))}
          
          {sendMessage.isPending && (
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
            placeholder={`Message ${conversation.personality}... (Shift+Enter for newline)`}
            className="w-full pr-14 py-4 pl-6 rounded-3xl shadow-lg bg-card border border-card-border focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none min-h-[56px] max-h-[200px] text-base"
            disabled={sendMessage.isPending}
            rows={1}
            style={{ 
              height: 'auto',
              minHeight: '56px'
            }}
            ref={el => {
              if (el) {
                el.style.height = 'auto';
                el.style.height = Math.min(el.scrollHeight, 200) + 'px';
              }
            }}
          />
          <Button
            size="icon"
            className="absolute right-2 bottom-2 h-10 w-10 rounded-full bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
            onClick={handleSend}
            disabled={!input.trim() || sendMessage.isPending}
          >
            <Send className="h-4 w-4 ml-0.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}