"use client";
import { useEffect, useRef, useState } from "react";
import { DropdownMenu } from "./DropdownMenu";

export interface SortOption {
  value: string;
  label: string;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s ease", flex: "0 0 auto" }}
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function SortDropdown({
  value,
  options,
  onChange,
  ariaLabel
}: {
  value: string;
  options: SortOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => {
    const idx = options.findIndex((o) => o.value === value);
    return idx >= 0 ? idx : 0;
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function toggle() {
    const idx = options.findIndex((o) => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);
    setOpen((o) => !o);
  }

  function moveActive(next: number) {
    const i = options.length === 0 ? 0 : next;
    setActiveIndex(i);
    optionRefs.current[i]?.focus({ preventScroll: true });
  }

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveActive((activeIndex + 1) % Math.max(1, options.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveActive((activeIndex - 1 + options.length) % Math.max(1, options.length));
    } else if (e.key === "Home") {
      e.preventDefault();
      moveActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      moveActive(Math.max(0, options.length - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const option = options[activeIndex];
      if (option) choose(option.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <span className="dropdown-wrap" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="input chip-btn sort-trigger"
        onClick={toggle}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span>{current ? current.label : ""}</span>
        <Chevron open={open} />
      </button>
      <DropdownMenu open={open} anchorRef={triggerRef} onClose={() => setOpen(false)} role="listbox" minAnchorWidth minWidth={220} closeOnEscape={false}>
        {options.map((o, i) => (
          <button
            key={o.value}
            ref={(el) => {
              optionRefs.current[i] = el;
            }}
            type="button"
            role="option"
            aria-selected={o.value === value}
            tabIndex={i === activeIndex ? 0 : -1}
            className={"chip-btn dropdown-item" + (o.value === value ? " dropdown-item-selected" : "")}
            style={{ justifyContent: "space-between", fontSize: 14, padding: "8px 10px" }}
            onMouseEnter={() => setActiveIndex(i)}
            onClick={() => choose(o.value)}
          >
            <span>{o.label}</span>
            {o.value === value ? <span className="card-meta" style={{ marginTop: 0, fontSize: 12 }}>current</span> : null}
          </button>
        ))}
      </DropdownMenu>
    </span>
  );
}
