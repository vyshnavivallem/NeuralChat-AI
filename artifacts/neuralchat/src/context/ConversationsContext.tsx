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
  isPinned?: boolean;
}

export interface LocalConversation {
  id: string;
  title: string;
  personality: PersonalityId;
  messages: LocalMessage[];
  createdAt: string;
  updatedAt: string;
  isPinned: boolean;
}

interface ConversationsContextValue {
  conversations: LocalConversation[];
  getConversation: (id: string) => LocalConversation | undefined;
  createConversation: (personality: PersonalityId, title?: string) => LocalConversation;
  updateConversation: (id: string, patch: Partial<Pick<LocalConversation, "title" | "personality" | "isPinned">>) => void;
  deleteConversation: (id: string) => void;
  addMessage: (id: string, role: "user" | "assistant", content: string) => LocalMessage;
  pinConversation: (id: string) => void;
  unpinConversation: (id: string) => void;
  pinMessage: (convId: string, msgId: string) => void;
  unpinMessage: (convId: string, msgId: string) => void;
}

const LS_KEY_V2 = "neuralchat_v2";
const LS_KEY_V1 = "neuralchat_v1";

type V1Conversation = Omit<LocalConversation, "isPinned">;

function load(): LocalConversation[] {
  try {
    const rawV2 = localStorage.getItem(LS_KEY_V2);
    if (rawV2) return JSON.parse(rawV2) as LocalConversation[];
    const rawV1 = localStorage.getItem(LS_KEY_V1);
    if (rawV1) {
      const v1 = JSON.parse(rawV1) as V1Conversation[];
      return v1.map((c) => ({ ...c, isPinned: false }));
    }
    return [];
  } catch {
    return [];
  }
}

function save(convs: LocalConversation[]) {
  try {
    localStorage.setItem(LS_KEY_V2, JSON.stringify(convs));
  } catch {
    // quota exceeded or private browsing — degrade gracefully
  }
}

const ConversationsContext = createContext<ConversationsContextValue | null>(null);

export function ConversationsProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<LocalConversation[]>(load);

  useEffect(() => {
    save(conversations);
  }, [conversations]);

  const getConversation = useCallback(
    (id: string) => conversations.find((c) => c.id === id),
    [conversations],
  );

  const createConversation = useCallback(
    (personality: PersonalityId, title?: string): LocalConversation => {
      const newConv: LocalConversation = {
        id: crypto.randomUUID(),
        title: title?.trim() || "New Chat",
        personality,
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isPinned: false,
      };
      setConversations((prev) => [newConv, ...prev]);
      return newConv;
    },
    [],
  );

  const updateConversation = useCallback(
    (id: string, patch: Partial<Pick<LocalConversation, "title" | "personality" | "isPinned">>) => {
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

  const pinConversation = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPinned: true } : c)),
    );
  }, []);

  const unpinConversation = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPinned: false } : c)),
    );
  }, []);

  const pinMessage = useCallback((convId: string, msgId: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, isPinned: true } : m)) }
          : c,
      ),
    );
  }, []);

  const unpinMessage = useCallback((convId: string, msgId: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, isPinned: false } : m)) }
          : c,
      ),
    );
  }, []);

  return (
    <ConversationsContext.Provider
      value={{
        conversations,
        getConversation,
        createConversation,
        updateConversation,
        deleteConversation,
        addMessage,
        pinConversation,
        unpinConversation,
        pinMessage,
        unpinMessage,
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
