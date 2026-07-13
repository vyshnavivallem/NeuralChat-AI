import { useConversations } from "@/context/ConversationsContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, MessagesSquare, User, Bot } from "lucide-react";

export default function Stats() {
  const { conversations } = useConversations();

  const allMessages = conversations.flatMap((c) => c.messages);
  const totalConversations = conversations.length;
  const totalMessages = allMessages.length;
  const userMessages = allMessages.filter((m) => m.role === "user").length;
  const assistantMessages = allMessages.filter((m) => m.role === "assistant").length;

  const personalities = ["teacher", "friend", "coder"] as const;
  const byPersonality = personalities.map((p) => ({
    personality: p,
    count: conversations.filter((c) => c.personality === p).length,
  }));

  return (
    <div className="p-8 space-y-6 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Analytics</h1>
        <p className="text-sm text-muted-foreground">Your local session data</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover-elevate transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversations</CardTitle>
            <MessagesSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalConversations}</div>
          </CardContent>
        </Card>
        <Card className="hover-elevate transition-all delay-75">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMessages}</div>
          </CardContent>
        </Card>
        <Card className="hover-elevate transition-all delay-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Your Messages</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userMessages}</div>
          </CardContent>
        </Card>
        <Card className="hover-elevate transition-all delay-150">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Replies</CardTitle>
            <Bot className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assistantMessages}</div>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-xl font-semibold mt-8 mb-4">By Personality</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {byPersonality.map((p, i) => (
          <Card key={p.personality} className="hover-elevate transition-all" style={{ animationDelay: `${i * 100}ms` }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg capitalize">{p.personality}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">{p.count}</div>
              <p className="text-sm text-muted-foreground mt-1">Conversations</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
