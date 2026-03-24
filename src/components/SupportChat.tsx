import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Loader2, HelpCircle, Search } from "lucide-react";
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
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith("/admin");
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Admin-specific: search users to start new chats
  const isAdmin = profile?.role === "admin";
  const isBureau = profile?.role === "bureau";
  const isStateBureau = profile?.role === "state_bureau";
  const isStaff = isAdmin || isBureau || isStateBureau;

  // Staff can chat as admin role, regular users chat as user
  const canChat = profile && ["paid", "reporter", "bureau", "state_bureau", "channel", "admin"].includes(profile.role);

  // For staff: manage multiple chat targets
  const [chatTargetId, setChatTargetId] = useState<string | null>(null);
  const [chatTargetName, setChatTargetName] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [recentChats, setRecentChats] = useState<any[]>([]);
  const [showUserList, setShowUserList] = useState(true);

  useEffect(() => {
    if (!user || !canChat) return;

    if (isStaff) {
      // Staff: fetch recent chat users
      fetchRecentChats();
    } else {
      // Regular user: fetch own messages
      fetchUserMessages();
    }

    const channel = supabase
      .channel(`support-${user.id}-float`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "support_messages",
        filter: isStaff ? undefined : `user_id=eq.${user.id}`,
      }, (payload) => {
        const newMsg = payload.new as ChatMessage;
        if (isStaff) {
          if (chatTargetId && newMsg.user_id === chatTargetId) {
            setMessages(prev => [...prev, newMsg]);
          }
          fetchRecentChats();
        } else {
          if (newMsg.user_id === user.id) {
            setMessages(prev => [...prev, newMsg]);
            if (newMsg.sender_role === "admin" && !open) {
              setUnread(prev => prev + 1);
            }
          }
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, canChat, chatTargetId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (open && user && unread > 0 && !isStaff) {
      supabase.from("support_messages").update({ read: true }).eq("user_id", user.id).eq("sender_role", "admin").eq("read", false).then(() => setUnread(0));
    }
  }, [open]);

  const fetchUserMessages = async () => {
    if (!user) return;
    const { data } = await supabase.from("support_messages").select("*").eq("user_id", user.id).order("created_at", { ascending: true }).limit(100);
    setMessages((data as ChatMessage[]) || []);
    setUnread((data || []).filter((m: any) => m.sender_role === "admin" && !m.read).length);
  };

  const fetchRecentChats = async () => {
    if (!user) return;
    const { data } = await supabase.from("support_messages").select("user_id, created_at").order("created_at", { ascending: false });
    if (data) {
      const uniqueUsers = new Map<string, string>();
      (data as any[]).forEach((m: any) => { if (!uniqueUsers.has(m.user_id)) uniqueUsers.set(m.user_id, m.created_at); });
      const userIds = Array.from(uniqueUsers.keys());
      if (userIds.length > 0) {
        const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").in("id", userIds);
        const unreadCounts = new Map<string, number>();
        const { data: unreadData } = await supabase.from("support_messages").select("user_id").eq("sender_role", "user").eq("read", false);
        (unreadData || []).forEach((m: any) => unreadCounts.set(m.user_id, (unreadCounts.get(m.user_id) || 0) + 1));
        setRecentChats(userIds.map(uid => ({ ...(profiles || []).find((p: any) => p.id === uid), lastMessage: uniqueUsers.get(uid), unread: unreadCounts.get(uid) || 0 })).filter(u => u.full_name));
      }
    }
  };

  const searchUsers = async (query: string) => {
    if (!query.trim()) { setSearchResults([]); return; }
    setSearching(true);
    const { data } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").or(`full_name.ilike.%${query}%,username.ilike.%${query}%`).limit(10);
    setSearchResults(data || []);
    setSearching(false);
  };

  const openChatWith = async (targetId: string, targetName: string) => {
    setChatTargetId(targetId);
    setChatTargetName(targetName);
    setShowUserList(false);
    const { data } = await supabase.from("support_messages").select("*").eq("user_id", targetId).order("created_at", { ascending: true }).limit(100);
    setMessages((data as ChatMessage[]) || []);
    // Mark as read
    await supabase.from("support_messages").update({ read: true }).eq("user_id", targetId).eq("sender_role", "user").eq("read", false);
    fetchRecentChats();
  };

  const sendMessage = async () => {
    if (!input.trim() || !user || sending) return;
    setSending(true);

    if (isStaff && chatTargetId) {
      // Staff sending as admin
      const { error } = await supabase.from("support_messages").insert({
        user_id: chatTargetId,
        sender_id: user.id,
        sender_role: "admin",
        message: input.trim(),
      } as any);
      if (!error) setInput("");
    } else if (!isStaff) {
      // Regular user
      const { error } = await supabase.from("support_messages").insert({
        user_id: user.id,
        sender_id: user.id,
        sender_role: "user",
        message: input.trim(),
      } as any);
      if (!error) setInput("");
    }
    setSending(false);
  };

  if (!canChat || isAdminPage) return null;

  const totalUnread = isStaff ? recentChats.reduce((s, u) => s + (u.unread || 0), 0) : unread;

  return (
    <>
      {/* Floating Button */}
      <motion.button
        onClick={() => setOpen(!open)}
        className={cn(
          "fixed bottom-20 right-4 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-colors",
          open ? "bg-[hsl(0,0%,20%)]" : "bg-[hsl(0,100%,50%)]"
        )}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        {open ? <X className="w-6 h-6 text-white" /> : <MessageCircle className="w-6 h-6 text-white" />}
        {totalUnread > 0 && !open && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 text-black text-[10px] font-bold rounded-full flex items-center justify-center">
            {totalUnread}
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
            <div className="bg-[hsl(0,100%,50%)] px-4 py-3 flex items-center gap-3">
              {isStaff && !showUserList && (
                <button onClick={() => { setShowUserList(true); setChatTargetId(null); }} className="text-white">
                  <X className="w-4 h-4" />
                </button>
              )}
              <HelpCircle className="w-5 h-5 text-white" />
              <div>
                <p className="text-sm font-bold text-white">
                  {isStaff ? (chatTargetName || "Support Chat") : "Need Help?"}
                </p>
                <p className="text-[10px] text-white/70">MSS Support Team</p>
              </div>
            </div>

            {/* Staff: User list or search */}
            {isStaff && showUserList ? (
              <div className="flex-1 overflow-y-auto bg-background">
                <div className="p-2">
                  <div className="relative mb-2">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search user by name..."
                      className="pl-8 h-8 text-xs"
                      value={searchQuery}
                      onChange={e => { setSearchQuery(e.target.value); searchUsers(e.target.value); }}
                    />
                  </div>
                  {searchQuery && searchResults.length > 0 && (
                    <div className="mb-2 border-b border-border pb-2">
                      <p className="text-[10px] text-muted-foreground mb-1 px-1">Search Results</p>
                      {searchResults.map(u => (
                        <button key={u.id} onClick={() => { openChatWith(u.id, u.full_name); setSearchQuery(""); setSearchResults([]); }}
                          className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 text-left">
                          <Avatar className="w-7 h-7"><AvatarImage src={u.avatar_url} /><AvatarFallback className="text-[9px]">{u.full_name?.[0]}</AvatarFallback></Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{u.full_name}</p>
                            <p className="text-[10px] text-muted-foreground">@{u.username} • {u.role}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="text-[10px] text-muted-foreground mb-1 px-1">Recent Chats</p>
                  {recentChats.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-6">No chats yet. Search a user to start.</p>
                  ) : recentChats.map(u => (
                    <button key={u.id} onClick={() => openChatWith(u.id, u.full_name)}
                      className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 text-left">
                      <Avatar className="w-7 h-7"><AvatarImage src={u.avatar_url} /><AvatarFallback className="text-[9px]">{u.full_name?.[0]}</AvatarFallback></Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{u.full_name}</p>
                        <p className="text-[10px] text-muted-foreground">@{u.username}</p>
                      </div>
                      {u.unread > 0 && <span className="w-4 h-4 bg-[hsl(0,100%,50%)] text-white text-[9px] rounded-full flex items-center justify-center">{u.unread}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* Messages */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[200px] max-h-[300px] bg-background">
                  {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-8">
                      <MessageCircle className="w-8 h-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">नमस्ते! कैसे मदद कर सकते हैं?</p>
                      <p className="text-xs text-muted-foreground mt-1">Send your query below</p>
                    </div>
                  )}
                  {messages.map((msg) => {
                    const isMine = isStaff ? msg.sender_role === "admin" : msg.sender_role === "user";
                    return (
                      <div key={msg.id} className={cn("flex", isMine ? "justify-end" : "justify-start")}>
                        <div className={cn(
                          "max-w-[80%] px-3 py-2 rounded-2xl text-sm",
                          isMine ? "bg-[hsl(0,100%,50%)] text-white rounded-br-md" : "bg-muted text-foreground rounded-bl-md"
                        )}>
                          <p className="break-words">{msg.message}</p>
                          <p className={cn("text-[9px] mt-0.5", isMine ? "text-white/60" : "text-muted-foreground")}>
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Input */}
                <div className="p-2 border-t border-border bg-card">
                  <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="flex items-center gap-2">
                    <Input
                      placeholder="Type your message..."
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      className="flex-1 h-9 text-sm bg-background"
                      disabled={sending || (isStaff && !chatTargetId)}
                    />
                    <Button type="submit" size="icon" className="h-9 w-9 bg-[hsl(0,100%,50%)] hover:bg-red-700 text-white" disabled={!input.trim() || sending || (isStaff && !chatTargetId)}>
                      {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </Button>
                  </form>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}