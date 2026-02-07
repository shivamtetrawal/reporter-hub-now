import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Video, DollarSign, Search,
  CheckCircle, XCircle, Shield, UserPlus,
  Download, Clock
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface UserProfile {
  id: string;
  full_name: string;
  username: string;
  email: string | null;
  role: string;
  state: string | null;
  district: string | null;
  category: string | null;
  avatar_url: string | null;
  approval_status: string | null;
  created_at: string;
}

interface NewsItem {
  id: string;
  caption: string;
  category: string;
  status: string | null;
  created_at: string;
  reporter: { full_name: string; username: string } | null;
}

interface Payment {
  id: string;
  amount: number;
  payment_type: string;
  status: string | null;
  created_at: string;
  user: { full_name: string; username: string } | null;
}

export default function AdminPanel() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [activeTab, setActiveTab] = useState("users");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [usersLoading, setUsersLoading] = useState(true);
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [newsStatus, setNewsStatus] = useState("all");
  const [newsLoading, setNewsLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [stats, setStats] = useState({ totalUsers: 0, totalNews: 0, totalRevenue: 0, activeReporters: 0 });

  const isAdmin = profile?.role === "admin";

  const fetchStats = async () => {
    const [usersRes, newsRes, paymentsRes, reportersRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("news").select("id", { count: "exact", head: true }),
      supabase.from("payments").select("amount").eq("status", "completed"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "reporter"),
    ]);
    setStats({
      totalUsers: usersRes.count || 0,
      totalNews: newsRes.count || 0,
      totalRevenue: paymentsRes.data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0,
      activeReporters: reportersRes.count || 0,
    });
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    let query = supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (roleFilter !== "all") query = query.eq("role", roleFilter as any);
    const { data } = await query;
    setUsers(data || []);
    setUsersLoading(false);
  };

  const fetchNews = async () => {
    setNewsLoading(true);
    let query = supabase
      .from("news")
      .select(`id, caption, category, status, created_at,
        reporter:profiles!news_reporter_id_fkey(full_name, username)`)
      .order("created_at", { ascending: false })
      .limit(100);
    if (newsStatus !== "all") query = query.eq("status", newsStatus as any);
    const { data } = await query;
    const formatted = (data || []).map(item => ({
      ...item,
      reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
    }));
    setNewsList(formatted as any[]);
    setNewsLoading(false);
  };

  const fetchPayments = async () => {
    setPaymentsLoading(true);
    const { data } = await supabase
      .from("payments")
      .select(`id, amount, payment_type, status, created_at,
        user:profiles!payments_user_id_fkey(full_name, username)`)
      .order("created_at", { ascending: false })
      .limit(100);
    const formatted = (data || []).map(item => ({
      ...item,
      user: Array.isArray(item.user) ? item.user[0] : item.user,
    }));
    setPayments(formatted as any[]);
    setPaymentsLoading(false);
  };

  useEffect(() => {
    if (isAdmin) {
      fetchStats();
      fetchPayments();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) fetchUsers();
  }, [isAdmin, roleFilter]);

  useEffect(() => {
    if (isAdmin) fetchNews();
  }, [isAdmin, newsStatus]);

  if (!isAdmin) {
    return (
      <AppLayout headerTitle="Admin Panel">
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <Shield className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Access denied. Admin only.</p>
          <Button className="mt-4" onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </AppLayout>
    );
  }

  const updateUserRole = async (userId: string, newRole: string) => {
    const { error } = await supabase.from("profiles").update({ role: newRole as any }).eq("id", userId);
    if (error) { toast.error("Failed to update role"); return; }
    toast.success("Role updated");
    fetchUsers();
  };

  const approveNews = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "approved" as any, bureau_approved: true }).eq("id", newsId);
    if (error) { toast.error("Failed to approve"); return; }
    toast.success("News approved");
    fetchNews();
  };

  const rejectNews = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "rejected" as any }).eq("id", newsId);
    if (error) { toast.error("Failed to reject"); return; }
    toast.success("News rejected");
    fetchNews();
  };

  const filteredUsers = users.filter(u =>
    u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  const roleBadge = (role: string) => {
    const colors: Record<string, string> = {
      free: "bg-muted text-muted-foreground",
      paid: "bg-accent/10 text-accent",
      reporter: "bg-primary/10 text-primary",
      bureau: "bg-purple-500/10 text-purple-500",
      admin: "bg-yellow-500/10 text-yellow-500",
    };
    return colors[role] || colors.free;
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]);
    const csv = [headers.join(","), ...data.map(row => headers.map(h => JSON.stringify(row[h] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${filename}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout headerTitle="Admin Panel" showSearch={false}>
      <div className="p-4 pb-24 max-w-6xl mx-auto">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-accent" },
            { label: "Total News", value: stats.totalNews, icon: Video, color: "text-primary" },
            { label: "Revenue (₹)", value: stats.totalRevenue.toLocaleString(), icon: DollarSign, color: "text-green-500" },
            { label: "Reporters", value: stats.activeReporters, icon: UserPlus, color: "text-orange-500" },
          ].map((stat) => (
            <Card key={stat.label} className="border-border">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-full bg-muted flex items-center justify-center", stat.color)}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xl font-bold font-headline">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="users"><Users className="w-4 h-4 mr-1.5" />Users</TabsTrigger>
            <TabsTrigger value="news"><Video className="w-4 h-4 mr-1.5" />News</TabsTrigger>
            <TabsTrigger value="payments"><DollarSign className="w-4 h-4 mr-1.5" />Payments</TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search users..." className="pl-10 h-9" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-28 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="reporter">Reporter</SelectItem>
                  <SelectItem value="bureau">Bureau</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => exportCSV(users, "users")}>
                <Download className="w-4 h-4" />
              </Button>
            </div>
            <div className="rounded-lg border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="hidden md:table-cell">Location</TableHead>
                    <TableHead className="hidden md:table-cell">Status</TableHead>
                    <TableHead>Change Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="w-7 h-7">
                            <AvatarImage src={u.avatar_url || undefined} />
                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{u.full_name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium leading-tight">{u.full_name}</p>
                            <p className="text-[11px] text-muted-foreground">@{u.username}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium", roleBadge(u.role))}>{u.role}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                        {u.district ? `${u.district}, ` : ""}{u.state || "-"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className={cn("text-[11px]", u.approval_status === "approved" ? "text-green-500" : u.approval_status === "pending" ? "text-yellow-500" : "text-red-500")}>
                          {u.approval_status || "approved"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Select value={u.role} onValueChange={(v) => updateUserRole(u.id, v)}>
                          <SelectTrigger className="w-24 h-7 text-[11px]"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="free">Free</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="reporter">Reporter</SelectItem>
                            <SelectItem value="bureau">Bureau</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="news">
            <div className="flex items-center gap-2 mb-4">
              <Select value={newsStatus} onValueChange={setNewsStatus}>
                <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-lg border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Caption</TableHead>
                    <TableHead>Reporter</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {newsList.map((n) => (
                    <TableRow key={n.id}>
                      <TableCell className="max-w-[200px]">
                        <p className="text-sm truncate">{n.caption}</p>
                        <p className="text-[11px] text-muted-foreground">{n.category} • {new Date(n.created_at).toLocaleDateString()}</p>
                      </TableCell>
                      <TableCell className="text-sm">{n.reporter?.full_name || "Unknown"}</TableCell>
                      <TableCell>
                        <span className={cn("text-[11px] font-medium capitalize",
                          n.status === "approved" ? "text-green-500" : n.status === "pending" ? "text-yellow-500" : "text-red-500"
                        )}>{n.status}</span>
                      </TableCell>
                      <TableCell>
                        {n.status === "pending" && (
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-green-500" onClick={() => approveNews(n.id)}>
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => rejectNews(n.id)}>
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="payments">
            <div className="flex justify-end mb-4">
              <Button variant="outline" size="sm" onClick={() => exportCSV(payments, "payments")}>
                <Download className="w-4 h-4 mr-1.5" />Export
              </Button>
            </div>
            <div className="rounded-lg border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>User</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">No payments yet</TableCell>
                    </TableRow>
                  ) : payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-sm">{p.user?.full_name || "Unknown"}</TableCell>
                      <TableCell className="text-xs capitalize">{p.payment_type.replace(/_/g, " ")}</TableCell>
                      <TableCell className="text-sm font-medium">₹{Number(p.amount).toLocaleString()}</TableCell>
                      <TableCell>
                        <span className={cn("text-[11px] font-medium capitalize",
                          p.status === "completed" ? "text-green-500" : p.status === "pending" ? "text-yellow-500" : "text-red-500"
                        )}>{p.status}</span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
