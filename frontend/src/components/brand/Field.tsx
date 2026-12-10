import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const fieldClass = "h-11 w-full border-2 border-primary bg-white px-3 text-primary outline-hidden placeholder:text-muted-foreground focus:border-secondary";

export function Field({ label, error, children, className, hint }: { label: string; error?: string | undefined; children: ReactNode; className?: string; hint?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block font-display text-xs uppercase text-primary">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs font-bold text-destructive">{error}</span>}
    </label>
  );
}
export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(fieldClass, className)} {...p} />
));
TextInput.displayName = "TextInput";
export const SelectInput = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select ref={ref} className={cn(fieldClass, className)} {...p} />
));
SelectInput.displayName = "SelectInput";
export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(fieldClass, "h-24 py-2", className)} {...p} />
));
TextArea.displayName = "TextArea";

export function ChoiceGroup<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-3">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cn("border-2 border-primary px-5 py-2.5 font-display text-sm uppercase transition-colors", value === o.value ? "bg-primary text-primary-foreground shadow-block-brown" : "bg-white text-primary hover:bg-muted")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
