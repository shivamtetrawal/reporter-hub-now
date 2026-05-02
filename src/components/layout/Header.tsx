import { Bell, Search, Moon, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion } from "framer-motion";

import appLogo from "@/assets/logo.png";

interface HeaderProps {
  showSearch?: boolean;
  title?: string;
}

export function Header({ showSearch = true, title }: HeaderProps) {
  const { profile, user } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 glass-header safe-top">
      <div className="flex items-center justify-between px-4 py-2 max-w-screen-2xl mx-auto">
        {/* Logo / Title */}
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 rounded-lg overflow-hidden"
          >
            <img src={appLogo} alt="MSS Newz" className="w-full h-full object-contain" />
          </motion.div>
          {!title && (
            <span className="font-bold text-lg text-foreground tracking-tight hidden sm:inline">
              MSS <span className="text-primary">NEWZ</span>
            </span>
          )}
          {title && (
            <h1 className="font-bold text-lg text-foreground tracking-tight">{title}</h1>
          )}
        </Link>

        {/* Search bar (center) */}
        {showSearch && (
          <Link
            to="/explore"
            className="hidden sm:flex items-center flex-1 max-w-md mx-6 h-10 border border-border rounded-full overflow-hidden hover:border-primary/30 transition-all duration-300 hover:shadow-sm group"
          >
            <div className="flex-1 px-4 text-sm text-muted-foreground group-hover:text-foreground/60 transition-colors">
              Search videos, channels, categories…
            </div>
            <div className="h-full px-5 bg-secondary flex items-center justify-center border-l border-border group-hover:bg-primary/5 transition-colors">
              <Search className="w-4 h-4 text-foreground" />
            </div>
          </Link>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1">
          {showSearch && (
            <Button variant="ghost" size="icon" className="sm:hidden h-10 w-10 rounded-full hover:bg-primary/5" asChild>
              <Link to="/explore">
                <Search className="w-5 h-5" />
              </Link>
            </Button>
          )}

          <motion.div whileTap={{ rotate: 180 }} transition={{ duration: 0.3 }}>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full hover:bg-primary/5"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {resolvedTheme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
          </motion.div>

          <Button variant="ghost" size="icon" className="relative h-10 w-10 rounded-full hover:bg-primary/5" asChild>
            <Link to="/notifications">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-primary rounded-full pulse-dot" />
            </Link>
          </Button>

          {user ? (
            <Link to="/profile" className="ml-1">
              <motion.div whileHover={{ scale: 1.05 }} className="gradient-ring">
                <Avatar className="w-8 h-8 border-2 border-background">
                  <AvatarImage src={profile?.avatar_url || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                    {profile?.full_name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
              </motion.div>
            </Link>
          ) : (
            <Button size="sm" className="h-9 bg-primary text-primary-foreground rounded-full px-4 ml-1 font-medium hover:bg-primary/90 transition-colors" asChild>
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
