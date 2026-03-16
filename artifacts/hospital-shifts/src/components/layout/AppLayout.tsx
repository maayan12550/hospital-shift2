import React from "react";
import { Link, useLocation } from "wouter";
import { CalendarDays, Users, Clock, ShieldAlert, BarChart2, Activity } from "lucide-react";
import { cn } from "../../lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "לוח משמרות", icon: CalendarDays },
  { href: "/employees", label: "ניהול עובדים", icon: Users },
  { href: "/shifts", label: "ניהול תורנויות", icon: Clock },
  { href: "/exceptions", label: "יומן הסתייגויות", icon: ShieldAlert },
  { href: "/stats", label: "סטטיסטיקות", icon: BarChart2 },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background font-sans text-foreground selection:bg-primary/20">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-l border-border/50 bg-card shadow-xl shadow-black/5 flex flex-col z-10 sticky top-0 h-screen">
        <div className="p-5 flex items-center gap-3 border-b border-border/50">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/25">
            <Activity className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight leading-none">שיבוץ חכם</h1>
            <p className="text-xs text-muted-foreground mt-0.5">מערכת ניהול תורנויות</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-150 group font-medium text-sm",
                  isActive
                    ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                    : "text-foreground/70 hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className={cn("w-4.5 h-4.5 flex-shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center border-2 border-background shadow-sm">
              <span className="font-bold text-xs text-secondary-foreground">מנ</span>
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
        <header className="h-14 border-b border-border/50 bg-card/50 backdrop-blur-md sticky top-0 z-10 flex items-center px-6 shadow-sm">
          <h2 className="font-semibold text-base text-foreground/90">
            {NAV_ITEMS.find(i => isActiveRoute(location, i.href))?.label || "לוח בקרה"}
          </h2>
        </header>

        <div className="flex-1 p-6 overflow-x-hidden relative">
          <div className="absolute top-0 right-0 -z-10 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[80px] opacity-40 pointer-events-none" />
          <div className="max-w-7xl mx-auto">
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
