import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  Moon,
  Home,
  Radio,
  Lock,
  Compass,
  Layers,
  Settings,
  User,
  LogOut,
  LayoutGrid,
  ArrowRight,
} from "lucide-react";
import { SERVICE_PILLARS, getClientServicesByPillar } from "@/lib/services";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Header() {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  // Don't show header on auth page or full-screen reader
  if (location === "/auth" || location === "/login" || location.startsWith("/ebook-reader")) {
    return null;
  }

  // Core Navigation Tabs
  const NAV_TABS = [
    { href: "/", label: "Home", icon: Home, description: "Compose & Check-in", matches: ["/"] },
    { href: "/feed", label: "Feed", icon: Compass, description: "Public Whispers", matches: ["/feed", "/whispers"] },
    { href: "/practice", label: "Practice", icon: Layers, description: "Book-to-Practice Exercises", matches: ["/practice"] },
    { href: "/resonance", label: "Resonance", icon: Radio, description: "1:1 Live Mood Match", matches: ["/resonance", "/resonance-filter", "/resonance-chat"] },
    { href: "/sanctuary", label: "Sanctuary", icon: Lock, description: "Personal Private Vault", matches: ["/sanctuary", "/diaries", "/night-thoughts", "/digital-journals", "/nightly-reflection"] },
  ];

  const isTabActive = (tab: (typeof NAV_TABS)[number]) =>
    tab.href === "/"
      ? location === "/"
      : tab.matches.some((prefix) => location === prefix || location.startsWith(`${prefix}/`));

  return (
    <>
      {/* Desktop & Tablet Top Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/[0.06] bg-[#0A0A0C]/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
              <img
                src="/favicon-96.png"
                alt="Nocturne logo"
                className="w-8 h-8 rounded-xl shadow-lg shadow-indigo-500/20 object-cover"
              />
              <span className="font-bold text-lg tracking-tight text-white font-sans">
                Nocturne
              </span>
            </Link>

            {/* Desktop Navigation Tabs */}
            <nav className="hidden md:flex items-center gap-1">
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = isTabActive(tab);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? "bg-white/[0.08] text-white shadow-sm border border-white/10"
                        : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03]"
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? "text-indigo-400" : "text-zinc-500"}`} />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Action Icons: All Doors Launcher, Settings & User Profile */}
          <div className="flex items-center gap-3">
            {/* Compact Quick-Launcher for All Service Doors */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                    location === "/explore"
                      ? "bg-white/[0.08] border-white/10 text-white"
                      : "bg-white/[0.03] hover:bg-white/[0.08] border-white/5 text-zinc-400 hover:text-white"
                  }`}
                  title="All Doors (Explore Services)"
                  aria-label="All Doors (Explore Services)"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={8}
                className="w-[340px] sm:w-[420px] p-4 bg-[#0E0E14]/98 border-white/10 text-white shadow-2xl backdrop-blur-xl rounded-2xl"
              >
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/[0.06]">
                  <div>
                    <p className="text-sm font-semibold text-white">Nocturne Doors</p>
                    <p className="text-[11px] text-zinc-400">Jump straight to any service</p>
                  </div>
                  <Link
                    href="/explore"
                    className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-indigo-200 font-medium"
                  >
                    <span>Explore all</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
                  {SERVICE_PILLARS.map((pillar) => {
                    const items = getClientServicesByPillar(pillar.id);
                    return (
                      <div key={pillar.id} className="space-y-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5 px-1">
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: pillar.accent }}
                          />
                          {pillar.title}
                        </p>
                        {items.map((service) => {
                          const Icon = service.icon;
                          return (
                            <Link
                              key={service.id}
                              href={service.route}
                              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors text-xs text-zinc-200"
                            >
                              <Icon
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: service.accent }}
                              />
                              <span className="truncate">{service.title}</span>
                            </Link>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>

            {/* Standardized Settings Gear Icon */}
            <Link
              href="/settings"
              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                location === "/settings"
                  ? "bg-white/[0.08] border-white/10 text-white"
                  : "bg-white/[0.03] hover:bg-white/[0.08] border-white/5 text-zinc-400 hover:text-white"
              }`}
              title="Settings"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </Link>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 rounded-xl p-0 hover:bg-white/10">
                    <div className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-tr from-purple-900/40 to-indigo-900/40 border border-purple-500/30">
                      <User className="h-4 w-4 text-purple-300" />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 bg-[#0E0E14] border-white/10 text-white shadow-2xl" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none text-white">
                        {user.displayName || user.anonymousHandle || user.username || "Night Wanderer"}
                      </p>
                      <p className="text-xs leading-none text-zinc-500">
                        {user.email || "Anonymous Midnight Soul"}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem asChild className="hover:bg-white/5 cursor-pointer focus:bg-white/5 focus:text-white">
                    <Link href="/profile" className="flex w-full items-center">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile & Badges</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="hover:bg-white/5 cursor-pointer focus:bg-white/5 focus:text-white">
                    <Link href="/settings" className="flex w-full items-center">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                    className="text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer focus:bg-rose-500/10 focus:text-rose-300"
                    onClick={() => logoutMutation.mutate()}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Fade to Sleep (Log out)</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/auth">
                <Button size="sm" className="bg-white/[0.05] border border-white/10 hover:bg-white/10 text-white text-xs px-3.5 h-8">
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Navigation Bar: Fixed flex-nowrap bug, smooth horizontal scroll */}
        <div className="md:hidden border-t border-white/[0.04] bg-[#0A0A0C]/95 backdrop-blur-xl px-2 py-1.5">
          <nav className="flex items-center gap-1.5 overflow-x-auto flex-nowrap scrollbar-none py-0.5 px-1">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = isTabActive(tab);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex-1 shrink-0 min-w-[76px] flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                      : "text-zinc-400 hover:text-zinc-200 bg-white/[0.02] border border-transparent"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-indigo-400" : "text-zinc-500"}`} />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
    </>
  );
}
