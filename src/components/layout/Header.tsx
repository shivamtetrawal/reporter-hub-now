import { Bell, Search, Moon, Sun, Globe } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import appLogo from "@/assets/logo.png";
import { motion } from "framer-motion";

interface HeaderProps {
  showSearch?: boolean;
  title?: string;
}

export function Header({ showSearch = true, title }: HeaderProps) {
  const { profile, user } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 glass safe-top">
      <div className="flex items-center justify-between px-4 py-2.5 max-w-7xl mx-auto">
        {/* Logo / Title */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <motion.div
            whileHover={{ rotate: [0, -5, 5, 0] }}
            transition={{ duration: 0.4 }}
            className="w-9 h-9 rounded-xl overflow-hidden shadow-glow ring-1 ring-primary/20"
          >
            <img src={appLogo} alt="MSS Newz" className="w-full h-full object-contain" />
          </motion.div>
          {!title && (
            <span className="font-headline text-xl gradient-text tracking-wide group-hover:tracking-wider transition-all duration-300">
              MSS NEWZ
            </span>
          )}
          {title && (
            <h1 className="font-headline text-xl text-foreground tracking-wide">{title}</h1>
          )}
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {showSearch && (
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-muted/80 interactive" asChild>
              <Link to="/explore">
                <Search className="w-[18px] h-[18px]" />
              </Link>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full hover:bg-muted/80 interactive"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          >
            <motion.div
              key={resolvedTheme}
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 0.25 }}
            >
              {resolvedTheme === "dark" ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </motion.div>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-muted/80 interactive">
                <Globe className="w-[18px] h-[18px]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[130px] glass">
              <DropdownMenuItem onClick={() => {}} className="gap-2 text-sm">🇬🇧 English</DropdownMenuItem>
              <DropdownMenuItem onClick={() => {}} className="gap-2 text-sm">🇮🇳 हिन्दी</DropdownMenuItem>
              <DropdownMenuItem onClick={() => {}} className="gap-2 text-sm">🇮🇳 मराठी</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <Button variant="ghost" size="icon" className="relative h-9 w-9 rounded-full hover:bg-muted/80 interactive" asChild>
            <Link to="/notifications">
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full ring-2 ring-card animate-pulse" />
            </Link>
          </Button>

          {user ? (
            <Link to="/profile" className="ml-1">
              <Avatar className="w-8 h-8 border-2 border-primary/30 hover:border-primary/60 transition-colors ring-2 ring-transparent hover:ring-primary/10">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
          ) : (
            <Button variant="default" size="sm" className="h-8 bg-primary text-primary-foreground rounded-full px-5 ml-1 shadow-glow/30 interactive" asChild>
              <Link to="/auth">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
