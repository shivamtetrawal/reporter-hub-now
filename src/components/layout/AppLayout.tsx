import { ReactNode } from "react";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";
import { useAuth } from "@/hooks/useAuth";

interface AppLayoutProps {
  children: ReactNode;
  showHeader?: boolean;
  showNav?: boolean;
  headerTitle?: string;
  showSearch?: boolean;
}

export function AppLayout({
  children,
  showHeader = true,
  showNav = true,
  headerTitle,
  showSearch = true,
}: AppLayoutProps) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {showHeader && <Header title={headerTitle} showSearch={showSearch} />}
      
      <main className="flex-1 pb-16 max-w-screen-2xl w-full mx-auto">
        {children}
      </main>

      {showNav && <BottomNav />}
    </div>
  );
}
