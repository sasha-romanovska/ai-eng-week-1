"use client";

import dynamic from "next/dynamic";

// The chat reads saved conversations from the browser's localStorage,
// so it renders in the browser only.
const ChatApp = dynamic(() => import("@/components/ChatApp"), { ssr: false });

export default function Home() {
  return <ChatApp />;
}
