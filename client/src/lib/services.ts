import {
  MessageSquare,
  Zap,
  Radio,
  Users,
  Coffee,
  Mic,
  Mail,
  MessageCircle,
  Lock,
  Layers,
  Sparkles,
  BookMarked,
  Brain,
  Headphones,
  Sliders,
  Leaf,
  Library,
  BookOpen,
  Moon,
  Flame,
  type LucideIcon,
} from "lucide-react";
import {
  SERVICE_PILLARS,
  SERVICES_CATALOG,
  LIVE_SERVICES,
  getServicesByPillar,
  type ServiceDefinition,
  type ServicePillarId,
} from "@shared/services";

const ICON_BY_ID: Record<string, LucideIcon> = {
  feed: MessageSquare,
  "night-thoughts": Zap,
  resonance: Radio,
  "night-circles": Users,
  "midnight-cafe": Coffee,
  "starlit-speaker": Mic,
  "moon-messenger": Mail,
  "night-conversations": MessageCircle,
  sanctuary: Lock,
  practice: Layers,
  "nightly-reflection": Sparkles,
  "digital-journals": BookMarked,
  "mind-maze": Brain,
  "music-mood": Headphones,
  "nightcap-studio": Sliders,
  "mindful-spaces": Leaf,
  library: Library,
  "read-card": BookOpen,
  "read-alone": Moon,
  "read-tonight": Flame,
};

export interface ClientService extends ServiceDefinition {
  icon: LucideIcon;
  route: string;
}

export function getServiceIcon(id: string): LucideIcon {
  return ICON_BY_ID[id] ?? Moon;
}

export const CLIENT_SERVICES: ClientService[] = SERVICES_CATALOG.map((s) => ({
  ...s,
  icon: getServiceIcon(s.id),
  route: s.slug,
}));

export const LIVE_CLIENT_SERVICES: ClientService[] = CLIENT_SERVICES.filter(
  (s) => s.status === "live"
);

export const HOME_CLIENT_SERVICES: ClientService[] = LIVE_CLIENT_SERVICES.filter(
  (s) => s.featuredOnHome
);

export function getClientServicesByPillar(
  pillar: ServicePillarId,
  includeBeta = false
): ClientService[] {
  return CLIENT_SERVICES.filter(
    (s) =>
      s.pillar === pillar &&
      (includeBeta ? s.status !== "coming_soon" : s.status === "live")
  );
}

export { SERVICE_PILLARS, SERVICES_CATALOG, LIVE_SERVICES, getServicesByPillar };
export type { ServiceDefinition, ServicePillarId };
