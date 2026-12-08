"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject
} from "react";
import { createPortal } from "react-dom";

interface Position {
  top: number;
  left: number;
  width?: number;
  maxHeight: number;
  ready: boolean;
}

const INITIAL_POS: Position = {
  top: 0,
  left: 0,
  maxHeight: 360,
  ready: false
};

/**
 * Portal-rendered dropdown panel anchored to a trigger element.
 *
 * Rendering directly under document.body keeps the menu above sibling cards,
 * hovered transforms, and footer layers so nothing can clip or paint over it.
 * Coordinates clamp to the viewport on all four edges and follow scroll/resize.
 */
export function DropdownMenu({
  open,
  anchorRef,
  onClose,
  role = "menu",
  ariaLabelledBy,
  matchAnchorWidth = false,
  minAnchorWidth = false,
  closeOnEscape = true,
  minWidth,
  children
}: {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  role?: string;
  ariaLabelledBy?: string;
  matchAnchorWidth?: boolean;
  minAnchorWidth?: boolean;
  closeOnEscape?: boolean;
  minWidth?: number;
  children: ReactNode;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [pos, setPos] = useState<Position>(INITIAL_POS);

  useLayoutEffect(() => {
    if (!open) {
      setPos(INITIAL_POS);
      return;
    }

    function updatePosition(fromScroll = false) {
      const anchor = anchorRef.current;
      const menu = menuRef.current;
      if (!anchor || !menu) return;

      const rect = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 12;
      const gap = 8;

      if (fromScroll && (rect.bottom < -4 || rect.top > vh + 4)) {
        onCloseRef.current();
        return;
      }

      const maxAllowedWidth = vw - pad * 2;
      const targetWidth = matchAnchorWidth
        ? Math.min(rect.width, maxAllowedWidth)
        : minAnchorWidth
          ? Math.min(Math.max(rect.width, minWidth ?? 220), maxAllowedWidth)
          : undefined;
      if (targetWidth !== undefined) {
        menu.style.width = targetWidth + "px";
        menu.style.minWidth = targetWidth + "px";
      }

      const menuRect = menu.getBoundingClientRect();
      const menuWidth = targetWidth ?? menuRect.width;
      const naturalHeight = Math.min(menu.scrollHeight + 2, vh - pad * 2);

      const spaceBelow = vh - rect.bottom - gap - pad;
      const spaceAbove = rect.top - gap - pad;
      const openUp = naturalHeight > spaceBelow && spaceAbove > spaceBelow;

      const availableHeight = Math.max(120, openUp ? spaceAbove : spaceBelow);
      const actualHeight = Math.min(naturalHeight, availableHeight);

      let top = openUp ? rect.top - gap - actualHeight : rect.bottom + gap;
      top = Math.max(pad, Math.min(top, vh - actualHeight - pad));

      let left = rect.left;
      if (left + menuWidth > vw - pad) {
        left = rect.right - menuWidth;
      }
      left = Math.max(pad, Math.min(left, vw - menuWidth - pad));

      const nextPos: Position = {
        top: Math.round(top),
        left: Math.round(left),
        width: targetWidth !== undefined ? Math.round(targetWidth) : undefined,
        maxHeight: Math.round(availableHeight),
        ready: true
      };
      setPos((prev) =>
        prev.ready === nextPos.ready &&
        prev.top === nextPos.top &&
        prev.left === nextPos.left &&
        prev.width === nextPos.width &&
        prev.maxHeight === nextPos.maxHeight
          ? prev
          : nextPos
      );
    }

    updatePosition(false);

    let raf = 0;
    const schedule = (fromScroll: boolean) => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = 0;
        updatePosition(fromScroll);
      });
    };

    const onScroll = () => schedule(true);
    const onResize = () => schedule(false);

    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && menuRef.current) {
      observer = new ResizeObserver(() => schedule(false));
      observer.observe(menuRef.current);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [open, anchorRef, matchAnchorWidth, minAnchorWidth, minWidth]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node | null;
      if (!target) return;
      if (anchorRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      onCloseRef.current();
    }

    function onKeyDown(e: KeyboardEvent) {
      if (!closeOnEscape || e.key !== "Escape") return;
      e.preventDefault();
      onCloseRef.current();
      anchorRef.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, anchorRef, closeOnEscape]);

  if (!open || typeof document === "undefined") return null;

  const style: CSSProperties = {
    position: "fixed",
    top: pos.top,
    left: pos.left,
    maxHeight: pos.maxHeight,
    opacity: pos.ready ? 1 : 0,
    ...(pos.width !== undefined ? { width: pos.width, minWidth: pos.width } : {}),
    ...(minWidth !== undefined && pos.width === undefined
      ? { minWidth: `min(${minWidth}px, calc(100vw - 24px))` }
      : {})
  };

  return createPortal(
    <div
      ref={menuRef}
      className="dropdown dropdown-portal"
      role={role}
      aria-labelledby={ariaLabelledBy}
      style={style}
    >
      {children}
    </div>,
    document.body
  );
}
