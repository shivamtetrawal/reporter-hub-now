import { Bell, Search, Menu } from "lucide-react";
import { motion } from "framer-motion";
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
    <header className="sticky top-0 z-40 glass safe-top">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2">
            <motion.div
              initial={{ rotate: -10 }}
              animate={{ rotate: 0 }}
              className="w-10 h-10 rounded-xl bg-gradient-breaking flex items-center justify-center"
            >
              <span className="font-headline text-lg text-white">MSS</span>
            </motion.div>
            {!title && (
              <div className="flex flex-col">
                <span className="font-headline text-xl leading-none gradient-text">
                  MSS NEWZ
                </span>
                <span className="text-[10px] text-muted-foreground tracking-widest uppercase">
                  Breaking Stories
                </span>
              </div>
            )}
            {title && (
              <h1 className="font-headline text-xl">{title}</h1>
            )}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {showSearch && (
            <Button variant="ghost" size="icon" asChild>
              <Link to="/explore">
                <Search className="w-5 h-5" />
              </Link>
            </Button>
          )}
          
          <Button variant="ghost" size="icon" className="relative" asChild>
            <Link to="/notifications">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
            </Link>
          </Button>

          {user ? (
            <Link to="/profile">
              <Avatar className="w-8 h-8 border-2 border-primary/50">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/20 text-primary text-xs">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
          ) : (
            <Button variant="default" size="sm" asChild>
              <Link to="/auth">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
