import { Bell, Search, Flame } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import appLogo from "@/assets/logo.png";

interface HeaderProps {
  showSearch?: boolean;
  title?: string;
}

export function Header({ showSearch = true, title }: HeaderProps) {
  const { profile, user } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-xl border-b border-border safe-top">
      <div className="flex items-center justify-between px-4 py-2 max-w-7xl mx-auto">
        <div className="flex items-center gap-2.5">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl overflow-hidden shadow-glow">
              <img src={appLogo} alt="MSS Newz" className="w-full h-full object-contain" />
            </div>
            {!title && (
              <span className="font-headline text-xl gradient-text tracking-wide">
                MSS NEWZ
              </span>
            )}
            {title && (
              <h1 className="font-headline text-xl text-foreground tracking-wide">{title}</h1>
            )}
          </Link>
        </div>

        <div className="flex items-center gap-0.5">
          {showSearch && (
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" asChild>
              <Link to="/explore">
                <Search className="w-[18px] h-[18px]" />
              </Link>
            </Button>
          )}
          
          <Button variant="ghost" size="icon" className="relative h-9 w-9 rounded-full" asChild>
            <Link to="/notifications">
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full ring-2 ring-card" />
            </Link>
          </Button>

          {user ? (
            <Link to="/profile">
              <Avatar className="w-8 h-8 border-2 border-primary/30 ml-0.5">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
          ) : (
            <Button variant="default" size="sm" className="h-8 bg-primary text-primary-foreground rounded-full px-4 ml-1" asChild>
              <Link to="/auth">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
