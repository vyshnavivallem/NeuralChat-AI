import { Link, useLocation } from "wouter";
import { MessageSquare, BarChart2, Users, PlusCircle, Bot, Code, GraduationCap } from "lucide-react";
import { useListConversations, useCreateConversation, useListPersonalities } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListConversationsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: conversations, isLoading } = useListConversations();
  const { data: personalities } = useListPersonalities();
  const createConversation = useCreateConversation();

  const handleNewChat = (personalityId: "teacher" | "friend" | "coder") => {
    createConversation.mutate(
      { data: { title: "New Conversation", personality: personalityId } },
      {
        onSuccess: (newConv) => {
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          setLocation(`/?c=${newConv.id}`);
        },
      }
    );
  };

  const getIcon = (id: string) => {
    if (id === "teacher") return <GraduationCap className="h-4 w-4" />;
    if (id === "coder") return <Code className="h-4 w-4" />;
    return <Bot className="h-4 w-4" />;
  };

  return (
    <div className="w-72 border-r bg-sidebar flex flex-col h-[100dvh]">
      <div className="p-5 border-b">
        <h1 className="text-2xl font-bold text-sidebar-foreground tracking-tight flex items-center gap-2">
          <Bot className="h-6 w-6 text-primary" />
          NeuralChat
        </h1>
      </div>
      
      <div className="p-4 flex-1 overflow-y-auto space-y-6">
        <div className="space-y-1">
          <Button 
            variant={location === "/" && !location.includes("?c=") ? "secondary" : "ghost"} 
            className="w-full justify-start font-medium"
            onClick={() => setLocation("/")}
          >
            <MessageSquare className="mr-3 h-5 w-5" />
            Chat
          </Button>
          <Button 
            variant={location === "/personalities" ? "secondary" : "ghost"} 
            className="w-full justify-start font-medium"
            onClick={() => setLocation("/personalities")}
          >
            <Users className="mr-3 h-5 w-5" />
            Personalities
          </Button>
          <Button 
            variant={location === "/stats" ? "secondary" : "ghost"} 
            className="w-full justify-start font-medium"
            onClick={() => setLocation("/stats")}
          >
            <BarChart2 className="mr-3 h-5 w-5" />
            Stats
          </Button>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3 px-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            <span>Conversations</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full" disabled={createConversation.isPending}>
                  <PlusCircle className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  New chat with...
                </div>
                {personalities?.map(p => (
                  <DropdownMenuItem key={p.id} onClick={() => handleNewChat(p.id as any)}>
                    {getIcon(p.id)}
                    <span className="ml-2">{p.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          <div className="space-y-1">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full mb-1" />)
            ) : conversations?.map(conv => (
              <Button
                key={conv.id}
                variant="ghost"
                className={`w-full justify-start font-normal h-10 ${location === `/?c=${conv.id}` ? 'bg-accent/50 text-accent-foreground' : ''}`}
                onClick={() => setLocation(`/?c=${conv.id}`)}
              >
                <span className="mr-2 text-muted-foreground opacity-70">
                  {getIcon(conv.personality)}
                </span>
                <span className="truncate">{conv.title || "Untitled"}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}