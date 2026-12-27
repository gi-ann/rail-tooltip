/**
 * RailTooltip.tsx
 * Zero-dependency shared tooltip for vertical icon rails.
 *
 * MIT License
 * Copyright (c) 2026 gi-ann
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";

export interface RailAction {
  id: string;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
}

export interface RailTooltipProps {
  items: RailAction[];
  activeId: string;
  onSelect: (id: string) => void;
  openDelay?: number;
  gracePeriod?: number;
  duration?: number;
}

const EASE_OUT_EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const TOOLTIP_HEIGHT = 30;

export function RailTooltip({
  items,
  activeId,
  onSelect,
  openDelay = 280,
  gracePeriod = 350,
  duration = 220,
}: RailTooltipProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const measureRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const openTimer = useRef<number | null>(null);
  const graceTimer = useRef<number | null>(null);
  const hoveredRef = useRef<number>(-1);
  const inGraceRef = useRef(false);
  const isOpenRef = useRef(false);
  const lastIndexRef = useRef<number>(-1);

  const [visible, setVisible] = useState(false);
  const [instant, setInstant] = useState(true);
  const [box, setBox] = useState({ y: 0, width: 0 });
  const [slot, setSlot] = useState<{ item: RailAction; dir: number; seq: number } | null>(null);
  const [exiting, setExiting] = useState<{ item: RailAction; dir: number; seq: number } | null>(null);

  useEffect(() => {
    return () => {
      if (openTimer.current) window.clearTimeout(openTimer.current);
      if (graceTimer.current) window.clearTimeout(graceTimer.current);
    };
  }, []);

  const measureWidth = useCallback((item: RailAction) => {
    const el = measureRef.current;
    if (!el) return 0;
    el.textContent = "";

    const text = document.createElement("span");
    text.textContent = item.label;
    el.appendChild(text);

    if (item.shortcut) {
      const kbd = document.createElement("kbd");
      kbd.className = "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[11px] font-mono";
      kbd.textContent = item.shortcut;
      el.appendChild(kbd);
    }

    return Math.ceil(el.getBoundingClientRect().width);
  }, []);

  const revealAt = useCallback((index: number, wasOpen: boolean) => {
    const rail = railRef.current;
    const btn = btnRefs.current[index];
    const item = items[index];
    if (!rail || !btn || !item) return;

    const railRect = rail.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const y = Math.round(btnRect.top - railRect.top + (btnRect.height - TOOLTIP_HEIGHT) / 2);
    const width = measureWidth(item);

    const prevIndex = lastIndexRef.current;
    const dir = wasOpen && prevIndex !== -1 && prevIndex !== index
      ? (index > prevIndex ? 1 : -1)
      : 0;

    if (!wasOpen) {
      setInstant(true);
      setBox({ y, width });
      setExiting(null);
      setSlot((prev) => ({ item, dir: 0, seq: (prev?.seq ?? 0) + 1 }));
      requestAnimationFrame(() => {
        setInstant(false);
        setVisible(true);
      });
    } else if (prevIndex !== index) {
      setInstant(false);
      setBox({ y, width });
      setSlot((prev) => {
        if (prev) setExiting({ item: prev.item, dir, seq: prev.seq });
        return { item, dir, seq: (prev?.seq ?? 0) + 1 };
      });
    }

    isOpenRef.current = true;
    lastIndexRef.current = index;
  }, [items, measureWidth]);

  useEffect(() => {
    if (!exiting) return;
    const id = window.setTimeout(() => setExiting(null), duration);
    return () => window.clearTimeout(id);
  }, [exiting, duration]);

  const handleEnter = (index: number) => {
    hoveredRef.current = index;
    if (openTimer.current) window.clearTimeout(openTimer.current);
    if (graceTimer.current) window.clearTimeout(graceTimer.current);

    if (isOpenRef.current) {
      revealAt(index, true);
      return;
    }

    if (inGraceRef.current || openDelay === 0) {
      revealAt(index, false);
      return;
    }

    openTimer.current = window.setTimeout(() => {
      if (hoveredRef.current === index) {
        revealAt(index, false);
      }
    }, openDelay);
  };

  const handleLeave = () => {
    hoveredRef.current = -1;
    if (openTimer.current) window.clearTimeout(openTimer.current);

    if (isOpenRef.current) {
      isOpenRef.current = false;
      setVisible(false);

      if (gracePeriod > 0) {
        inGraceRef.current = true;
        graceTimer.current = window.setTimeout(() => {
          inGraceRef.current = false;
        }, gracePeriod);
      }
    }
  };

  const slotDuration = Math.max(120, Math.round(duration * 0.82));

  return (
    <div
      ref={railRef}
      onPointerLeave={handleLeave}
      onBlur={(e) => {
        if (!railRef.current?.contains(e.relatedTarget as Node)) {
          handleLeave();
        }
      }}
      className="relative flex flex-col gap-1 p-1.5 rounded-lg bg-zinc-100 w-fit"
    >
      {items.map((item, index) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => { btnRefs.current[index] = el; }}
            type="button"
            aria-label={item.label}
            onPointerEnter={() => handleEnter(index)}
            onFocus={() => handleEnter(index)}
            onClick={() => onSelect(item.id)}
            className={
              isActive
                ? "w-9 h-9 rounded-md flex items-center justify-center bg-zinc-900 text-white outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                : "w-9 h-9 rounded-md flex items-center justify-center text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-900 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            }
          >
            {item.icon}
          </button>
        );
      })}

      {/* Off-screen width probe */}
      <span
        ref={measureRef}
        aria-hidden="true"
        className="fixed -top-[9999px] -left-[9999px] invisible inline-flex items-center gap-1.5 px-2.5 whitespace-nowrap text-xs font-medium"
      />

      {/* Shared floating tooltip surface */}
      <div
        ref={tipRef}
        role="tooltip"
        aria-hidden={!visible}
        style={{
          height: TOOLTIP_HEIGHT,
          width: box.width,
          transform: `translate3d(${visible ? 0 : -4}px, ${box.y}px, 0)`,
          opacity: visible ? 1 : 0,
          transition: instant
            ? "opacity 140ms ease"
            : `transform ${duration}ms ${EASE_OUT_EXPO}, width ${duration}ms ${EASE_OUT_EXPO}, opacity 140ms ease`,
        }}
        className="absolute left-14 top-0 rounded-md bg-zinc-900 text-zinc-50 overflow-hidden pointer-events-none z-20"
      >
        {exiting && (
          <SlotLabel
            key={`exit-${exiting.seq}`}
            item={exiting.item}
            fromY={0}
            toY={-6 * exiting.dir}
            fromOpacity={1}
            toOpacity={0}
            duration={slotDuration}
          />
        )}
        {slot && (
          <SlotLabel
            key={`enter-${slot.seq}`}
            item={slot.item}
            fromY={6 * slot.dir}
            toY={0}
            fromOpacity={slot.dir === 0 ? 1 : 0}
            toOpacity={1}
            duration={slotDuration}
          />
        )}
      </div>
    </div>
  );
}

function SlotLabel({
  item,
  fromY,
  toY,
  fromOpacity,
  toOpacity,
  duration,
}: {
  item: RailAction;
  fromY: number;
  toY: number;
  fromOpacity: number;
  toOpacity: number;
  duration: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !el.animate || (fromY === toY && fromOpacity === toOpacity)) return;
    el.animate(
      [
        { transform: `translate3d(0, ${fromY}px, 0)`, opacity: fromOpacity },
        { transform: `translate3d(0, ${toY}px, 0)`, opacity: toOpacity },
      ],
      { duration, easing: EASE_OUT_EXPO, fill: "forwards" }
    );
  }, [fromY, toY, fromOpacity, toOpacity, duration]);

  return (
    <span
      ref={ref}
      className="absolute inset-0 flex items-center gap-1.5 px-2.5 whitespace-nowrap text-xs font-medium leading-none"
    >
      <span>{item.label}</span>
      {item.shortcut && (
        <kbd className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded bg-zinc-800 text-zinc-400 text-[11px] font-mono">
          {item.shortcut}
        </kbd>
      )}
    </span>
  );
}
