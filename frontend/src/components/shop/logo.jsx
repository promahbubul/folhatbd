import { cn } from "@/lib/utils";

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="6" fill="#12602f" />
      <path d="M9 8h14v4H13.5v3.5H21v4h-7.5V25H9z" fill="#fff" />
      <circle cx="22.5" cy="23" r="3" fill="#f08a24" />
    </svg>
  );
}

export function Logo({ name, className }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xl font-bold md:text-2xl", className)}>
      <LogoMark className="max-sm:hidden" />
      {name}
    </span>
  );
}
