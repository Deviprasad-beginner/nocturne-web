import { useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Compass, Search, Sparkles } from "lucide-react";
import { SEO } from "@/components/SEO";
import {
  SERVICE_PILLARS,
  LIVE_CLIENT_SERVICES,
  type ServicePillarId,
} from "@/lib/services";
import { Input } from "@/components/ui/input";

export default function ExplorePage() {
  const [selectedPillar, setSelectedPillar] = useState<ServicePillarId | "all">("all");
  const [query, setQuery] = useState("");

  const normalizedQuery = query.trim().toLowerCase();

  const filteredPillars = useMemo(() => {
    return SERVICE_PILLARS.filter(
      (pillar) => selectedPillar === "all" || pillar.id === selectedPillar
    )
      .map((pillar) => {
        const services = LIVE_CLIENT_SERVICES.filter((service) => {
          if (service.pillar !== pillar.id) return false;
          if (!normalizedQuery) return true;
          return (
            service.title.toLowerCase().includes(normalizedQuery) ||
            service.tagline.toLowerCase().includes(normalizedQuery) ||
            service.description.toLowerCase().includes(normalizedQuery) ||
            pillar.title.toLowerCase().includes(normalizedQuery)
          );
        });
        return { ...pillar, services };
      })
      .filter((group) => group.services.length > 0);
  }, [selectedPillar, normalizedQuery]);

  const totalMatches = filteredPillars.reduce((sum, p) => sum + p.services.length, 0);

  return (
    <div className="min-h-screen bg-transparent text-white px-4 sm:px-6 py-8 sm:py-12">
      <SEO
        title="Explore Nocturne — All Late-Night Services & Doors"
        description="Choose your door into Nocturne: anonymous whispers, 1:1 mood matching, guided Book-to-Practice exercises, ambient sleep music, private journaling, and 70,000+ free books."
        path="/explore"
        keywords="explore nocturne, nocturne services, night social platform features, anonymous chat, sleep music, free books"
      />

      <div className="max-w-6xl mx-auto">
        {/* Hero */}
        <header className="mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs text-indigo-300 mb-4">
            <Compass className="w-3.5 h-3.5" />
            <span>{LIVE_CLIENT_SERVICES.length} Live Doors · One Sanctuary</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
            Where do you want to enter tonight?
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base max-w-2xl leading-relaxed">
            Every space inside Nocturne shares the same calm, anonymous sanctuary. Pick a door by
            mood or jump directly into the service you came for.
          </p>
        </header>

        {/* Search & Intent Filter */}
        <div className="flex flex-col gap-4 mb-8">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services (e.g. music, books, voice, journal)..."
              className="pl-10 bg-white/[0.04] border-white/10 text-white placeholder:text-zinc-500 focus-visible:ring-indigo-500/40"
              aria-label="Search Nocturne services"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedPillar("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                selectedPillar === "all"
                  ? "bg-white/[0.12] border-white/25 text-white"
                  : "bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              All Doors
            </button>
            {SERVICE_PILLARS.map((pillar) => {
              const active = selectedPillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setSelectedPillar(pillar.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? "text-white"
                      : "bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: `rgba(${pillar.accentRgb}, 0.18)`,
                          borderColor: `rgba(${pillar.accentRgb}, 0.45)`,
                        }
                      : undefined
                  }
                >
                  {pillar.intentLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grouped Pillars */}
        {totalMatches === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <Sparkles className="w-6 h-6 text-indigo-400 mx-auto mb-3" />
            <p className="text-zinc-200 font-medium mb-1">No matching doors found</p>
            <p className="text-zinc-500 text-sm mb-4">
              Try a different keyword or browse all pillars.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedPillar("all");
              }}
              className="text-xs text-indigo-300 hover:text-indigo-200 underline underline-offset-4"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {filteredPillars.map((pillar) => (
              <section key={pillar.id} aria-labelledby={`pillar-${pillar.id}`}>
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1 mb-4 pb-3 border-b border-white/[0.06]">
                  <div>
                    <h2
                      id={`pillar-${pillar.id}`}
                      className="text-xl font-semibold text-white flex items-center gap-2"
                    >
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: pillar.accent }}
                      />
                      {pillar.title}
                    </h2>
                    <p className="text-sm text-zinc-400 mt-0.5">{pillar.tagline}</p>
                  </div>
                  <span className="text-xs text-zinc-500">
                    {pillar.services.length} {pillar.services.length === 1 ? "door" : "doors"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pillar.services.map((service) => {
                    const Icon = service.icon;
                    return (
                      <Link
                        key={service.id}
                        href={service.route}
                        className="group rounded-2xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.16] p-5 transition-all flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div
                              className="w-10 h-10 rounded-xl flex items-center justify-center border"
                              style={{
                                backgroundColor: `rgba(${service.accentRgb}, 0.14)`,
                                borderColor: `rgba(${service.accentRgb}, 0.30)`,
                                color: service.accent,
                              }}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-mono text-zinc-500 group-hover:text-zinc-300 transition-colors">
                              {service.slug}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-white group-hover:text-indigo-200 transition-colors">
                            {service.title}
                          </h3>
                          <p className="text-xs text-zinc-400 mt-0.5 mb-2">{service.tagline}</p>
                          <p className="text-sm text-zinc-400/90 leading-relaxed">
                            {service.description}
                          </p>
                        </div>

                        <div
                          className="mt-4 pt-3 border-t border-white/[0.05] flex items-center justify-between text-xs font-medium"
                          style={{ color: service.accent }}
                        >
                          <span>Enter {service.title}</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
