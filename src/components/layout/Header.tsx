import { Bell, Search, Moon, Sun, Globe, Menu, Video } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import appLogo from "@/assets/logo.png";

interface HeaderProps {
  showSearch?: boolean;
  title?: string;
}

export function Header({ showSearch = true, title }: HeaderProps) {
  const { profile, user } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border safe-top">
      <div className="flex items-center justify-between px-4 py-2 max-w-screen-2xl mx-auto">
        {/* Logo / Title */}
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <div className="w-9 h-9 rounded-lg overflow-hidden">
            <img src={appLogo} alt="MSS Newz" className="w-full h-full object-contain" />
          </div>
          {!title && (
            <span className="font-bold text-lg text-foreground tracking-tight hidden sm:inline">
              MSS <span className="text-primary">NEWZ</span>
            </span>
          )}
          {title && (
            <h1 className="font-bold text-lg text-foreground tracking-tight">{title}</h1>
          )}
        </Link>

        {/* YouTube-style search bar (center) */}
        {showSearch && (
          <Link
            to="/explore"
            className="hidden sm:flex items-center flex-1 max-w-md mx-6 h-10 border border-border rounded-full overflow-hidden hover:border-accent/50 transition-colors"
          >
            <div className="flex-1 px-4 text-sm text-muted-foreground">
              Search news, reporters...
            </div>
            <div className="h-full px-5 bg-secondary flex items-center justify-center border-l border-border">
              <Search className="w-4 h-4 text-foreground" />
            </div>
          </Link>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1">
          {showSearch && (
            <Button variant="ghost" size="icon" className="sm:hidden h-10 w-10 rounded-full" asChild>
              <Link to="/explore">
                <Search className="w-5 h-5" />
              </Link>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          >
            {resolvedTheme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full">
                <Globe className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[140px]">
              <DropdownMenuItem onClick={() => {}} className="gap-2 text-sm">🇬🇧 English</DropdownMenuItem>
              <DropdownMenuItem onClick={() => {}} className="gap-2 text-sm">🇮🇳 हिन्दी</DropdownMenuItem>
              <DropdownMenuItem onClick={() => {}} className="gap-2 text-sm">🇮🇳 मराठी</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <Button variant="ghost" size="icon" className="relative h-10 w-10 rounded-full" asChild>
            <Link to="/notifications">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
            </Link>
          </Button>

          {user ? (
            <Link to="/profile" className="ml-1">
              <Avatar className="w-8 h-8">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
          ) : (
            <Button size="sm" className="h-9 bg-primary text-primary-foreground rounded-full px-4 ml-1 font-medium" asChild>
              <Link to="/auth">
                <span className="flex items-center gap-1.5">
                  <Avatar className="w-5 h-5 border border-primary-foreground/30">
                    <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground text-[8px]">
                      ?
                    </AvatarFallback>
                  </Avatar>
                  Sign in
                </span>
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
