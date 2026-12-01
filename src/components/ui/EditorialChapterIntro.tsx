import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Scene } from "@/components/motion/Scene";
import { SplitLines } from "@/components/motion/SplitLines";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SectionTitle } from "@/components/ui/SectionTitle";

/** Shared editorial opening. One markup, type ramp, reading axis and
 * motion sequence for each commercial chapter. Rail is a desktop
 * layout exception only; mobile and tablet always share the center.
 * The copy, actions and product logic remain owned by the caller. */
export function EditorialChapterIntro({
  id, label, headline, emphasis, children, rail = false, className,
}: {
  id: string;
  label: string;
  headline: string;
  emphasis: string;
  children: ReactNode;
  rail?: boolean;
  className?: string;
}) {
  return (
    <Scene className={cn("home-major-intro home-story-intro editorial-chapter-intro", rail && "home-editorial-intro--rail home-editorial-intro", className)}>
      <div className="scene-atmosphere"><Eyebrow>{label}</Eyebrow></div>
      <SplitLines as="h2" id={id} className="font-serif text-[color:var(--charcoal)]" lines={[
        headline,
        <SectionTitle.Em key="emphasis">{emphasis}</SectionTitle.Em>,
      ]} />
      <p className="scene-body story-beat text-[color:var(--charcoal-soft)]">{children}</p>
    </Scene>
  );
}
