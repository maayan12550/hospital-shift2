import React from "react";
import { Link, useLocation } from "wouter";
import { CalendarDays, Users, Clock, ShieldAlert, Activity } from "lucide-react";
import { cn } from "../../lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "לוח משמרות", icon: CalendarDays },
  { href: "/employees", label: "ניהול עובדים", icon: Users },
  { href: "/shifts", label: "ניהול תורנויות", icon: Clock },
  { href: "/exceptions", label: "יומן הסתייגויות", icon: ShieldAlert },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background font-sans text-foreground selection:bg-primary/20">
      {/* Sidebar */}
      <aside className="w-72 flex-shrink-0 border-l border-border/50 bg-card shadow-xl shadow-black/5 flex flex-col z-10 sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-4 border-b border-border/50">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/25">
            <Activity className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl tracking-tight leading-none">שיבוץ חכם</h1>
            <p className="text-xs text-muted-foreground mt-1 font-medium">מערכת ניהול תורנויות</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 group font-medium",
                  isActive 
                    ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20" 
                    : "text-foreground/80 hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className={cn("w-5 h-5 transition-transform group-hover:scale-110", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-6 border-t border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center border-2 border-background shadow-sm">
              <span className="font-bold text-sm text-secondary-foreground">מA</span>
            </div>
            <div>
              <p className="text-sm font-semibold">מנהל מערכת</p>
              <p className="text-xs text-muted-foreground">מחובר</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border/50 bg-card/50 backdrop-blur-md sticky top-0 z-10 flex items-center px-8 shadow-sm">
          <h2 className="font-display font-semibold text-lg text-foreground/90">
            {NAV_ITEMS.find(i => isActiveRoute(location, i.href))?.label || "לוח בקרה"}
          </h2>
        </header>
        
        <div className="flex-1 p-8 overflow-x-hidden relative">
           {/* Decorative background blur */}
           <div className="absolute top-0 right-0 -z-10 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[100px] opacity-50 pointer-events-none" />
           <div className="absolute bottom-0 left-0 -z-10 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[80px] opacity-50 pointer-events-none" />
           
           <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
             {children}
           </div>
        </div>
      </main>
    </div>
  );
}

function isActiveRoute(current: string, href: string) {
  if (href === "/") return current === "/";
  return current.startsWith(href);
}
