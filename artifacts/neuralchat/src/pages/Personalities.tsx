import { useListPersonalities, useCreateConversation } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { getListConversationsQueryKey } from "@workspace/api-client-react";
import { MessageCircle } from "lucide-react";

export default function Personalities() {
  const { data: personalities, isLoading } = useListPersonalities();
  const createConversation = useCreateConversation();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const handleStartChat = (personalityId: "teacher" | "friend" | "coder") => {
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

  if (isLoading) {
    return (
      <div className="p-8 space-y-6 max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight">AI Companions</h1>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">AI Companions</h1>
        <p className="text-muted-foreground mt-2">Choose a personality to start chatting.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {personalities?.map((p, i) => (
          <Card key={p.id} className="flex flex-col hover-elevate transition-all duration-300" style={{ animationDelay: `${i * 100}ms` }}>
            <CardHeader>
              <CardTitle className="text-2xl text-primary">{p.name}</CardTitle>
              <CardDescription className="font-medium text-foreground">{p.tagline}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <p className="text-sm text-muted-foreground leading-relaxed">{p.description}</p>
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full" 
                onClick={() => handleStartChat(p.id as any)}
                disabled={createConversation.isPending}
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Chat with {p.name}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}