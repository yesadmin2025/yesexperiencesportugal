import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * SectionTitle — the single H2 (or H1, optionally) used by every section
 * across the site, so mt / leading / tracking / weight stay harmonised
 * and no section invents its own scale.
 *
 * Variants follow the canonical ramp consolidated in the home page:
 *   • "default" — shared 30px mobile / 40px desktop (most sections)
 *   • "anchor"  — 40px mobile / 60px desktop (page anchors)
 *   • "compact" — 24px mobile / 30px desktop (dense / trust sections)
 *
 * Italic emphasis: pass JSX inside `children` and wrap the emphasised words
 * with the helper <SectionTitle.Em>...</SectionTitle.Em> — that renders
 * `italic font-normal text-[color:var(--teal)]`, the locked emphasis token.
 */

const baseClasses = "editorial-title-safe font-serif text-[color:var(--charcoal)] font-medium tracking-normal";

const sizeClasses = {
  default:
    "text-[length:var(--editorial-heading-size)] leading-[var(--editorial-heading-leading)] text-balance",
  anchor:
    "text-[length:var(--editorial-anchor-size)] leading-[var(--editorial-anchor-leading)] text-balance",
  compact:
    "text-[length:var(--editorial-compact-size)] leading-[var(--editorial-compact-leading)] text-balance",
} as const;

export type SectionTitleSize = keyof typeof sizeClasses;

export interface SectionTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: "h1" | "h2" | "h3";
  size?: SectionTitleSize;
  /** Margin-top for standalone titles. Public eyebrow stacks use the canonical 20px token. */
  spacing?: "tight" | "normal" | "loose";
  children: React.ReactNode;
}

const spacingClasses = {
  tight: "mt-4",
  normal: "mt-[var(--editorial-label-gap)]",
  loose: "mt-6",
} as const;

/**
 * Same classes as <SectionTitle>, for pages that write their <h1> literally
 * in the route file so source-reading audits can see the page's main heading.
 */
export function sectionTitleClassName(
  size: SectionTitleSize = "default",
  spacing: keyof typeof spacingClasses = "normal",
  className?: string,
) {
  return cn(baseClasses, sizeClasses[size], spacingClasses[spacing], className);
}

export const SectionTitleEm = Em;

function SectionTitleRoot({
  as: Tag = "h2",
  size = "default",
  spacing = "normal",
  className,
  children,
  ...rest
}: SectionTitleProps) {
  return (
    <Tag
      className={cn(baseClasses, sizeClasses[size], spacingClasses[spacing], className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function Em({ children, className, ...rest }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("italic font-medium text-[color:var(--teal)]", className)} {...rest}>
      {children}
    </span>
  );
}

export const SectionTitle = Object.assign(SectionTitleRoot, { Em });

export default SectionTitle;
