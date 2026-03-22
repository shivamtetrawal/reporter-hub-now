import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Loader2, HelpCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  user_id: string;
  message: string;
  sender_role: string;
  sender_id: string | null;
  read: boolean;
  created_at: string;
}

export function SupportChat() {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Only show for paid roles (not free, not admin)
  const canChat = profile && ["paid", "reporter", "bureau", "state_bureau", "channel"].includes(profile.role);

  useEffect(() => {
    if (!user || !canChat) return;

    const fetchMessages = async () => {
      const { data } = await supabase
        .from("support_messages")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(100);
      setMessages((data as ChatMessage[]) || []);
      setUnread((data || []).filter((m: any) => m.sender_role === "admin" && !m.read).length);
    };
    fetchMessages();

    // Realtime subscription
    const channel = supabase
      .channel(`support-${user.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "support_messages",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const newMsg = payload.new as ChatMessage;
        setMessages(prev => [...prev, newMsg]);
        if (newMsg.sender_role === "admin" && !open) {
          setUnread(prev => prev + 1);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, canChat]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  // Mark admin messages as read when opening
  useEffect(() => {
    if (open && user && unread > 0) {
      supabase
        .from("support_messages")
        .update({ read: true })
        .eq("user_id", user.id)
        .eq("sender_role", "admin")
        .eq("read", false)
        .then(() => setUnread(0));
    }
  }, [open]);

  const sendMessage = async () => {
    if (!input.trim() || !user || sending) return;
    setSending(true);
    const { error } = await supabase.from("support_messages").insert({
      user_id: user.id,
      sender_id: user.id,
      sender_role: "user",
      message: input.trim(),
    } as any);
    if (!error) setInput("");
    setSending(false);
  };

  if (!canChat) return null;

  return (
    <>
      {/* Floating Button */}
      <motion.button
        onClick={() => setOpen(!open)}
        className={cn(
          "fixed bottom-20 right-4 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-colors",
          open ? "bg-[hsl(0,0%,20%)]" : "bg-[hsl(var(--yt-red))]"
        )}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        {open ? <X className="w-6 h-6 text-white" /> : <MessageCircle className="w-6 h-6 text-white" />}
        {unread > 0 && !open && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 text-black text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread}
          </span>
        )}
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-36 right-4 z-50 w-80 sm:w-96 rounded-2xl shadow-2xl border border-border bg-card overflow-hidden flex flex-col"
            style={{ maxHeight: "60vh" }}
          >
            {/* Header */}
            <div className="bg-[hsl(var(--yt-red))] px-4 py-3 flex items-center gap-3">
              <HelpCircle className="w-5 h-5 text-white" />
              <div>
                <p className="text-sm font-bold text-white">Need Help?</p>
                <p className="text-[10px] text-white/70">MSS Support Team</p>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[200px] max-h-[300px] bg-background">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center py-8">
                  <MessageCircle className="w-8 h-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">नमस्ते! कैसे मदद कर सकते हैं?</p>
                  <p className="text-xs text-muted-foreground mt-1">Send your query below</p>
                </div>
              )}
              {messages.map((msg) => (
                <div key={msg.id} className={cn("flex", msg.sender_role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[80%] px-3 py-2 rounded-2xl text-sm",
                    msg.sender_role === "user"
                      ? "bg-[hsl(var(--yt-red))] text-white rounded-br-md"
                      : "bg-muted text-foreground rounded-bl-md"
                  )}>
                    <p className="break-words">{msg.message}</p>
                    <p className={cn("text-[9px] mt-0.5", msg.sender_role === "user" ? "text-white/60" : "text-muted-foreground")}>
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Input */}
            <div className="p-2 border-t border-border bg-card">
              <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="flex items-center gap-2">
                <Input
                  placeholder="Type your message..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="flex-1 h-9 text-sm bg-background"
                  disabled={sending}
                />
                <Button type="submit" size="icon" className="h-9 w-9 bg-[hsl(var(--yt-red))] hover:bg-red-700" disabled={!input.trim() || sending}>
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
