"use client";

import { useState, useEffect, lazy, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Minimize2, Loader2 } from "lucide-react";

// Lazy-load ChatView so it (and its Firebase Firestore subscriptions) only
// mounts the first time the user opens the chat panel. This keeps the FAB
// itself ultra-lightweight — zero Firestore reads while the panel is closed.
const ChatView = lazy(() =>
  import("./chat-view").then(m => ({ default: m.ChatView }))
);

// FloatingChat — a floating action button (FAB) that expands into a chat
// panel. Available globally across all dashboards (admin, mentor, student)
// so users can chat wherever they are inside the platform.
//
// Props:
//   user: the current user object (must have id, name, role, collegeCode, etc.)
//
// Behavior:
//   - FAB renders at fixed bottom-right of the viewport
//   - Click FAB → panel opens with ChatView inside
//   - Click minimize → panel closes, FAB returns
//   - ChatView is lazy-loaded: zero Firestore subscriptions while closed
//   - Guests are excluded (no chat access)
//   - Panel state (open/closed) is not persisted — starts closed each session
//
// Responsive:
//   - Mobile: panel is near-fullscreen (calc(100vw-2rem) × calc(100vh-2rem))
//   - Desktop: panel is 400px × 600px, max-height 80vh
export function FloatingChat({ user }: { user: any }) {
  const [open, setOpen] = useState(false);
  // Track whether ChatView has ever been mounted — once true, we keep it
  // mounted (just hidden) so the user doesn't lose their place when they
  // minimize and reopen. Set false again on logout (component unmounts).
  const [everOpened, setEverOpened] = useState(false);

  // Guests have no chat access — don't render the FAB at all.
  if (user?.role === "GUEST") return null;

  const handleOpen = () => {
    setOpen(true);
    setEverOpened(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  return (
    <>
      {/* Floating Action Button (FAB) */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="fab"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            onClick={handleOpen}
            className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition cq-glow border-2 border-white/20"
            title="Open chat"
            aria-label="Open chat"
          >
            <MessageCircle className="w-6 h-6 text-white" />
            {/* Pulsing ring to draw attention (subtle) */}
            <span className="absolute inset-0 rounded-full bg-cyan-400/30 animate-ping" style={{ animationDuration: "3s" }} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 30, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2.5rem)] sm:w-[420px] h-[calc(100vh-2.5rem)] sm:h-[600px] max-h-[85vh] bg-slate-900/95 backdrop-blur-xl border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 shrink-0">
              <h3 className="font-black text-white flex items-center gap-2 text-base">
                <MessageCircle className="w-5 h-5 text-cyan-400" />
                Chat
                <span className="flex items-center gap-1 ml-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </h3>
              <button
                onClick={handleClose}
                className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition"
                title="Minimize chat"
                aria-label="Minimize chat"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Body — ChatView (lazy-loaded) */}
            <div className="flex-1 overflow-y-auto p-3 cq-scroll">
              <Suspense
                fallback={
                  <div className="flex justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
                  </div>
                }
              >
                <ChatView user={user} />
              </Suspense>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
