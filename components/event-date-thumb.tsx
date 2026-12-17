"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import type { EventImage } from "@/lib/content";

const PER_CARD = 5;
const INTERVAL_MS = 3500;

/** Up to `n` photos spread evenly across the gallery, so the preview samples the whole event. */
function pickSpread<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr;
  return Array.from({ length: n }, (_, i) => arr[Math.floor((i * arr.length) / n)]);
}

/**
 * The month/day block on an event card, with up to five of the event's own
 * photos (spread evenly across its gallery) crossfading behind it.
 * `offset` staggers cards so they don't all change at the same moment.
 */
export function EventDateThumb({
  month,
  day,
  images,
  offset = 0,
  past,
}: {
  month: string;
  day: number;
  images: EventImage[];
  offset?: number;
  past?: boolean;
}) {
  const reduce = useReducedMotion();
  const slides = useMemo(() => pickSpread(images, PER_CARD), [images]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduce || slides.length <= 1) return;
    let id: ReturnType<typeof setInterval>;
    const start = setTimeout(() => {
      id = setInterval(
        () => setActive((a) => (a + 1) % slides.length),
        INTERVAL_MS,
      );
    }, offset);
    return () => {
      clearTimeout(start);
      clearInterval(id);
    };
  }, [reduce, slides.length, offset]);

  const hasPhotos = slides.length > 0;

  return (
    <div
      className={`relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl px-5 py-4 sm:w-24 ${
        hasPhotos
          ? "bg-forest-deep text-cream"
          : past
            ? "bg-sand text-forest"
            : "bg-forest text-cream"
      }`}
    >
      {slides.map((img, i) => (
        <Image
          key={img.src}
          src={img.src}
          alt=""
          fill
          sizes="(min-width: 640px) 6rem, 100vw"
          className={`object-cover transition-opacity duration-1000 ease-out ${
            i === active ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      {hasPhotos && (
        <div className="pointer-events-none absolute inset-0 bg-forest-deep/55" />
      )}
      <span className="relative text-xs font-semibold uppercase tracking-wide">
        {month}
      </span>
      <span className="font-display relative text-3xl font-semibold leading-none">
        {day}
      </span>
    </div>
  );
}
