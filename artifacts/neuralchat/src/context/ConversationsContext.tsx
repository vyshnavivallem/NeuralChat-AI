import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";

export type PersonalityId = "teacher" | "friend" | "coder";

export interface LocalMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface LocalConversation {
  id: string;
  title: string;
  personality: PersonalityId;
  messages: LocalMessage[];
  createdAt: string;
  updatedAt: string;
}

interface ConversationsContextValue {
  conversations: LocalConversation[];
  getConversation: (id: string) => LocalConversation | undefined;
  createConversation: (personality: PersonalityId, title?: string) => LocalConversation;
  updateConversation: (id: string, patch: Partial<Pick<LocalConversation, "title" | "personality">>) => void;
  deleteConversation: (id: string) => void;
  addMessage: (id: string, role: "user" | "assistant", content: string) => LocalMessage;
}

const LS_KEY = "neuralchat_v1";

function load(): LocalConversation[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LocalConversation[];
  } catch {
    return [];
  }
}

function save(convs: LocalConversation[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(convs));
  } catch {
    // quota exceeded or private browsing — degrade gracefully
  }
}

const ConversationsContext = createContext<ConversationsContextValue | null>(null);

export function ConversationsProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<LocalConversation[]>(load);

  // Keep localStorage in sync whenever state changes
  useEffect(() => {
    save(conversations);
  }, [conversations]);

  const getConversation = useCallback(
    (id: string) => conversations.find((c) => c.id === id),
    [conversations],
  );

  const createConversation = useCallback(
    (personality: PersonalityId, title?: string): LocalConversation => {
      const personalities = { teacher: "Teacher", friend: "Friend", coder: "Coder" };
      const newConv: LocalConversation = {
        id: crypto.randomUUID(),
        title: title?.trim() || `New chat with ${personalities[personality]}`,
        personality,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setConversations((prev) => [newConv, ...prev]);
      return newConv;
    },
    [],
  );

  const updateConversation = useCallback(
    (id: string, patch: Partial<Pick<LocalConversation, "title" | "personality">>) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c,
        ),
      );
    },
    [],
  );

  const deleteConversation = useCallback((id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const addMessage = useCallback(
    (id: string, role: "user" | "assistant", content: string): LocalMessage => {
      const msg: LocalMessage = {
        id: crypto.randomUUID(),
        role,
        content,
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, messages: [...c.messages, msg], updatedAt: new Date().toISOString() }
            : c,
        ),
      );
      return msg;
    },
    [],
  );

  return (
    <ConversationsContext.Provider
      value={{
        conversations,
        getConversation,
        createConversation,
        updateConversation,
        deleteConversation,
        addMessage,
      }}
    >
      {children}
    </ConversationsContext.Provider>
  );
}

export function useConversations() {
  const ctx = useContext(ConversationsContext);
  if (!ctx) throw new Error("useConversations must be used inside ConversationsProvider");
  return ctx;
}
