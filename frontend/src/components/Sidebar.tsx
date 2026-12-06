"use client";

export interface Conversation {
  id: string;
  title: string;
}

export default function Sidebar({
  conversations,
  activeId,
  open,
  onNew,
  onSelect,
  onDelete,
  onClose,
}: {
  conversations: Conversation[];
  activeId: string | null;
  open: boolean;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      {/* Dim the page behind the sidebar on small screens */}
      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-[var(--sidebar)] p-3 transition-transform md:static md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button
          onClick={onNew}
          className="mb-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-[var(--hover)]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New chat
        </button>

        <div className="px-3 pb-2 text-xs font-medium text-[var(--muted)]">Chats</div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto">
          {conversations.length === 0 && (
            <p className="px-3 text-sm text-[var(--muted)]">No chats yet</p>
          )}
          {conversations.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center rounded-lg text-sm hover:bg-[var(--hover)] ${
                c.id === activeId ? "bg-[var(--hover)]" : ""
              }`}
            >
              <button onClick={() => onSelect(c.id)} className="flex-1 truncate px-3 py-2 text-left">
                {c.title}
              </button>
              <button
                onClick={() => onDelete(c.id)}
                aria-label={`Delete ${c.title}`}
                className="px-2 text-[var(--muted)] opacity-0 hover:text-[var(--foreground)] group-hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
