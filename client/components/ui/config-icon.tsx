import {
  Banknote,
  Clock,
  CreditCard,
  Gift,
  Headphones,
  Heart,
  Leaf,
  MapPin,
  MessageCircle,
  Package,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  type LucideProps,
} from "lucide-react";
import type { IconName } from "@/config/icons";

const ICONS: Record<IconName, React.ComponentType<LucideProps>> = {
  truck: Truck,
  "shield-check": ShieldCheck,
  "rotate-ccw": RotateCcw,
  banknote: Banknote,
  gift: Gift,
  sparkles: Sparkles,
  store: Store,
  headphones: Headphones,
  clock: Clock,
  leaf: Leaf,
  package: Package,
  heart: Heart,
  star: Star,
  "map-pin": MapPin,
  "credit-card": CreditCard,
  "message-circle": MessageCircle,
};

/** Renders an icon named in the site config (icons are validated by the schema). */
export function ConfigIcon({ name, ...props }: { name: IconName } & LucideProps) {
  const Icon = ICONS[name];
  return <Icon aria-hidden {...props} />;
}
