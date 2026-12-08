"use client";

import type { ComponentType } from "react";
import { Check } from "lucide-react";
import { cn } from "@grovyn/utils";
import { useInView } from "./motion";
import { HUES, type HueKey, Stage } from "./ui";

export type Feature = {
  hue: HueKey;
  icon: ComponentType<{ className?: string }>;
  name: string;
  title: string;
  body: string;
  points: string[];
  Panel: ComponentType<{ play: boolean }>;
};

/** One feature: copy on one side, its product picture on a tinted stage on the other. Plays when scrolled to. */
export function FeatureRow({ feature: f, reverse }: { feature: Feature; reverse?: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>({ threshold: 0.25 });
  const I = f.icon;
  return (
    <section className="px-5 py-16 md:py-24">
      <div
        className={cn(
          "mx-auto grid max-w-6xl items-center gap-10 lg:gap-16",
          reverse ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
        )}
      >
        <div className={cn(reverse && "lg:order-2")}>
          <div className="flex items-center gap-2.5">
            <span className={cn("grid h-8 w-8 place-items-center rounded-lg", HUES[f.hue].chip)}>
              <I className="h-4 w-4" />
            </span>
            <span className={cn("t-m1 font-semibold", HUES[f.hue].text)}>{f.name}</span>
          </div>
          <h2 className="mk-display mk-h3 mt-4 max-w-[18ch]">
            {f.title}
          </h2>
          <p className="mk-body mt-4 max-w-[50ch] text-foreground/75">{f.body}</p>
          <ul className="mt-6 space-y-3">
            {f.points.map((p) => (
              <li key={p} className="flex gap-2.5 t-0 font-medium">
                <span className={cn("mt-[2px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full", HUES[f.hue].chip)}>
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div ref={ref} className={cn("min-w-0", reverse && "lg:order-1")}>
          <Stage hue={f.hue}>
            <f.Panel play={seen} />
          </Stage>
        </div>
      </div>
    </section>
  );
}

/** A compact grid of smaller capabilities that don't need a picture of their own. */
export function AlsoIncluded({
  title,
  items,
}: {
  title: string;
  items: { icon: ComponentType<{ className?: string }>; name: string; body: string }[];
}) {
  return (
    <section className="border-t border-border px-5 py-16 md:py-24">
      <div className="mx-auto max-w-6xl">
        <h2 className="mk-display mk-h4">{title}</h2>
        <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ icon: I, name, body }) => (
            <div key={name} className="flex gap-3.5">
              <I className="mt-0.5 h-5 w-5 shrink-0 text-foreground/60" />
              <div>
                <div className="t-0 font-semibold">{name}</div>
                <p className="mt-1 t-m1 text-foreground/70">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
