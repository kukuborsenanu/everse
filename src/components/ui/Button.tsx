import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "chamfer bg-accent text-white hover:brightness-110 active:brightness-95 disabled:opacity-50",
  secondary:
    "border border-line bg-surface text-ink hover:border-accent-text disabled:opacity-50",
  ghost: "text-ink-muted hover:text-ink disabled:opacity-50",
  danger: "border border-danger/60 text-danger hover:bg-danger/10 disabled:opacity-50",
};

export function buttonClasses(variant: Variant = "primary", className = "") {
  return `inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-semibold transition-[filter,border-color,color,background-color] duration-150 ease-signal ${variants[variant]} ${className}`;
}

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
