import type { ComponentType } from "react";
import {
  BarChart3,
  Box,
  Cloud,
  Code2,
  Cpu,
  Database,
  FileCode,
  GitBranch,
  Globe,
  Layers,
  Layout,
  Lock,
  Package,
  Palette,
  Search,
  Server,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Workflow,
  Wrench,
  Zap,
} from "lucide-react";

type IconComponent = ComponentType<{ className?: string; size?: number }>;

export const SKILL_ICON_MAP: Record<string, IconComponent> = {
  code: Code2,
  layout: Layout,
  server: Server,
  database: Database,
  wrench: Wrench,
  globe: Globe,
  terminal: Terminal,
  cpu: Cpu,
  shield: Shield,
  cloud: Cloud,
  layers: Layers,
  palette: Palette,
  smartphone: Smartphone,
  git: GitBranch,
  zap: Zap,
  package: Package,
  settings: Settings,
  chart: BarChart3,
  search: Search,
  filecode: FileCode,
  lock: Lock,
  workflow: Workflow,
  box: Box,
  sparkles: Sparkles,
};

export const SKILL_ICON_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "No icon" },
  { value: "code", label: "Code" },
  { value: "layout", label: "Frontend / Layout" },
  { value: "server", label: "Backend / Server" },
  { value: "database", label: "Database" },
  { value: "globe", label: "Web / CMS" },
  { value: "wrench", label: "Tools" },
  { value: "git", label: "Git / Version Control" },
  { value: "terminal", label: "Terminal / CLI" },
  { value: "cloud", label: "Cloud / DevOps" },
  { value: "layers", label: "Architecture / Layers" },
  { value: "palette", label: "UI / Design" },
  { value: "smartphone", label: "Mobile / Responsive" },
  { value: "search", label: "SEO / Search" },
  { value: "chart", label: "Analytics / Data" },
  { value: "shield", label: "Security" },
  { value: "lock", label: "Auth" },
  { value: "cpu", label: "Systems / C++" },
  { value: "filecode", label: "Languages / Scripts" },
  { value: "package", label: "Packages / Libraries" },
  { value: "workflow", label: "Automation / API" },
  { value: "settings", label: "Configuration" },
  { value: "box", label: "Containers / Modules" },
  { value: "zap", label: "Performance" },
  { value: "sparkles", label: "AI / Highlights" },
];

function isSafeImageUrl(value: string): boolean {
  if (value.startsWith("/")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Extracts a safe SVG data URL from raw <svg>...</svg> markup pasted from any icon website
 * by stripping scripts, event handlers, foreignObject, and javascript: URIs.
 * Rendering via <img src="data:image/svg+xml;..."> keeps execution strictly sandboxed.
 */
function sanitizeSvgToDataUrl(rawSvg: string): string | null {
  const trimmed = rawSvg.trim();
  if (!/^<svg[\s>]/i.test(trimmed)) return null;

  let cleaned = trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|xlink:href)\s*=\s*["']\s*javascript:[^"']*["']/gi, "");

  if (!/xmlns=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return `data:image/svg+xml;utf8,${encodeURIComponent(cleaned)}`;
}

export function SkillIcon({
  icon,
  className = "h-4 w-4",
}: {
  icon?: string | null;
  className?: string;
}) {
  const trimmed = icon?.trim() ?? "";
  if (!trimmed) return null;

  const key = trimmed.toLowerCase();
  const LucideIcon = SKILL_ICON_MAP[key];
  if (LucideIcon) {
    return <LucideIcon className={className} />;
  }

  // Raw pasted SVG icon code from any website (rendered safely inside sandboxed <img>)
  if (/^<svg[\s>]/i.test(trimmed)) {
    const dataUrl = sanitizeSvgToDataUrl(trimmed);
    if (dataUrl) {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={dataUrl} alt="" className={`${className} object-contain`} />;
    }
  }

  // Image URL (Supabase, Hostinger, WordPress, CDN, or relative /path)
  if (isSafeImageUrl(trimmed)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={trimmed} alt="" referrerPolicy="no-referrer" className={`${className} object-contain`} />;
  }

  // Fallback for emoji or short text glyph
  return (
    <span className="inline-flex items-center justify-center leading-none" aria-hidden>
      {trimmed.slice(0, 4)}
    </span>
  );
}
