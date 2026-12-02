"use client";

import { useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

const MOVE_THRESHOLD_PX = 12;

type PressableOptionProps = {
  children: ReactNode;
  onSelect: () => void;
  active?: boolean;
  className?: string;
} & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "onPointerDown" | "onPointerMove" | "onPointerCancel" | "type"
>;

/**
 * Mobile-safe button: activates only on a real tap.
 * Finger movement beyond a small threshold (scroll/swipe) cancels the press.
 */
export function PressableOption({
  children,
  onSelect,
  active,
  className = "",
  ...rest
}: PressableOptionProps) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  const cancelled = useRef(false);

  return (
    <button
      {...rest}
      type="button"
      aria-pressed={active}
      data-active={active ? "true" : "false"}
      className={className}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        origin.current = { x: e.clientX, y: e.clientY };
        cancelled.current = false;
      }}
      onPointerMove={(e) => {
        if (!origin.current || cancelled.current) return;
        const dx = Math.abs(e.clientX - origin.current.x);
        const dy = Math.abs(e.clientY - origin.current.y);
        if (dx > MOVE_THRESHOLD_PX || dy > MOVE_THRESHOLD_PX) {
          cancelled.current = true;
        }
      }}
      onPointerCancel={() => {
        cancelled.current = true;
        origin.current = null;
      }}
      onClick={(e) => {
        if (cancelled.current) {
          e.preventDefault();
          e.stopPropagation();
          cancelled.current = false;
          origin.current = null;
          return;
        }
        onSelect();
        origin.current = null;
      }}
    >
      {children}
    </button>
  );
}
