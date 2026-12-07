import { Sparkles } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-border bg-card/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
            <Sparkles className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight text-foreground">CareerAI</p>
            <p className="truncate text-xs text-muted-foreground sm:text-sm">Умный помощник в поиске работы</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
          Демо-версия
        </span>
      </div>
    </header>
  );
}
