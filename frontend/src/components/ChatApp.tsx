"use client";

import { useEffect, useRef, useState } from "react";
import Composer from "@/components/Composer";
import Message from "@/components/Message";
import Sidebar from "@/components/Sidebar";
import { streamAsk, type ChatMessage } from "@/lib/api";

interface Chat {
  id: string;
  title: string;
  messages: ChatMessage[];
}

const STORAGE_KEY = "week1-chats";

function loadChats(): Chat[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export default function ChatApp() {
  // Restore saved chats (kept in this browser only). This component renders
  // in the browser only (see app/page.tsx), so localStorage is available here.
  const [chats, setChats] = useState<Chat[]>(loadChats);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
    } catch {
      /* storage unavailable */
    }
  }, [chats]);

  const active = chats.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  // Keep the newest text in view while it streams.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chats, activeId]);

  function updateChat(id: string, fn: (c: Chat) => Chat) {
    setChats((prev) => prev.map((c) => (c.id === id ? fn(c) : c)));
  }

  async function send(text: string) {
    setError(null);
    const userMsg: ChatMessage = { role: "user", content: text };

    let chatId = activeId;
    let history: ChatMessage[];
    if (!active) {
      chatId = crypto.randomUUID();
      history = [userMsg];
      setChats((prev) => [{ id: chatId!, title: text.slice(0, 40), messages: [...history, { role: "assistant", content: "" }] }, ...prev]);
      setActiveId(chatId);
    } else {
      history = [...active.messages, userMsg];
      updateChat(active.id, (c) => ({ ...c, messages: [...history, { role: "assistant", content: "" }] }));
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    // Append each streamed chunk to the last (assistant) message.
    const appendToken = (token: string) =>
      updateChat(chatId!, (c) => {
        const msgs = [...c.messages];
        const last = msgs[msgs.length - 1];
        msgs[msgs.length - 1] = { ...last, content: last.content + token };
        return { ...c, messages: msgs };
      });

    try {
      await streamAsk(history, appendToken, controller.signal);
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setError((e as Error).message);
        // Drop the empty assistant reply if nothing arrived.
        updateChat(chatId!, (c) => {
          const last = c.messages[c.messages.length - 1];
          return last?.role === "assistant" && !last.content ? { ...c, messages: c.messages.slice(0, -1) } : c;
        });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  function newChat() {
    stop();
    setActiveId(null);
    setError(null);
    setSidebarOpen(false);
  }

  function deleteChat(id: string) {
    if (id === activeId) newChat();
    setChats((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        conversations={chats}
        activeId={activeId}
        open={sidebarOpen}
        onNew={newChat}
        onSelect={(id) => {
          if (streaming) stop();
          setActiveId(id);
          setError(null);
          setSidebarOpen(false);
        }}
        onDelete={deleteChat}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-2 px-4">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            className="rounded-lg p-2 hover:bg-[var(--hover)] md:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="text-lg font-semibold">Week 1 Chat</span>
          <span className="rounded-md bg-[var(--hover)] px-2 py-0.5 text-xs text-[var(--muted)]">gpt-4o-mini</span>
        </header>

        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4">
            <h1 className="mb-8 text-center text-3xl font-semibold">How can I help today?</h1>
            <div className="w-full max-w-3xl">
              <Composer onSend={send} onStop={stop} streaming={streaming} />
              {error && <p className="mt-3 text-center text-sm text-[var(--danger)]">{error}</p>}
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto max-w-3xl space-y-8 px-4 py-6">
                {messages.map((m, i) => (
                  <Message key={i} message={m} streaming={streaming && i === messages.length - 1} />
                ))}
                <div ref={bottomRef} />
              </div>
            </div>
            <div className="mx-auto w-full max-w-3xl px-4 pb-4">
              {error && <p className="mb-2 text-center text-sm text-[var(--danger)]">{error}</p>}
              <Composer onSend={send} onStop={stop} streaming={streaming} />
              <p className="mt-2 text-center text-xs text-[var(--muted)]">AI can make mistakes. Check important info.</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
