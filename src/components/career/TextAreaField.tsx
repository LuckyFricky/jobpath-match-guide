import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { MIN_TEXT_LENGTH } from "@/services/analysisService";
import { cn } from "@/lib/utils";

interface TextAreaFieldProps {
  id: string;
  title: string;
  description: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  icon: LucideIcon;
  disabled?: boolean;
  headerAction?: ReactNode;
}

export function TextAreaField({ id, title, description, placeholder, value, onChange, error, icon: Icon, disabled, headerAction }: TextAreaFieldProps) {
  const length = value.trim().length;
  const enough = length >= MIN_TEXT_LENGTH;
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="text-base font-semibold text-foreground">{title}</label>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>
      <textarea
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={`${id}-meta`}
        className={cn(
          "min-h-64 w-full resize-y rounded-xl border bg-background p-4 text-sm text-foreground outline-hidden transition placeholder:text-muted-foreground focus:ring-3 focus:ring-ring/30 disabled:opacity-60",
          error ? "border-destructive" : "border-input focus:border-primary",
        )}
      />
      <div id={`${id}-meta`} className="mt-2 flex items-start justify-between gap-3 text-xs">
        <span className="text-destructive" role={error ? "alert" : undefined}>{error}</span>
        <span className={cn("shrink-0 tabular-nums", enough ? "text-primary" : "text-muted-foreground")}>
          {value.length} / мин. {MIN_TEXT_LENGTH}
        </span>
      </div>
    </div>
  );
}
