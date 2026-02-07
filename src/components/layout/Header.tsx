import { Bell, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface HeaderProps {
  showSearch?: boolean;
  title?: string;
}

export function Header({ showSearch = true, title }: HeaderProps) {
  const { profile, user } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border safe-top">
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <span className="font-headline text-sm text-primary-foreground">MSS</span>
            </div>
            {!title && (
              <span className="font-headline text-xl gradient-text">
                MSS NEWZ
              </span>
            )}
            {title && (
              <h1 className="font-headline text-xl text-foreground">{title}</h1>
            )}
          </Link>
        </div>

        <div className="flex items-center gap-1">
          {showSearch && (
            <Button variant="ghost" size="icon" className="h-9 w-9" asChild>
              <Link to="/explore">
                <Search className="w-5 h-5" />
              </Link>
            </Button>
          )}
          
          <Button variant="ghost" size="icon" className="relative h-9 w-9" asChild>
            <Link to="/notifications">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full" />
            </Link>
          </Button>

          {user ? (
            <Link to="/profile">
              <Avatar className="w-8 h-8 border-2 border-primary/30">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
          ) : (
            <Button variant="default" size="sm" className="h-8 bg-primary text-primary-foreground" asChild>
              <Link to="/auth">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
