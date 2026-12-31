"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type Props = {
  /** The button's id, so a `<label htmlFor>` names it. */
  id: string;
  /** Submitted with the form, through a hidden input. */
  name: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
};

/**
 * A dropdown styled like the contact form's text fields: a field-shaped button that opens a list
 * of options under it. It follows the select-only combobox pattern (WAI-ARIA APG): arrows, Home
 * and End move through the options, Enter or Space picks one, Escape and Tab close it, and typing
 * a letter jumps to the next option starting with it. A hidden input carries the value into the
 * form and keeps `required` working: a submit with nothing picked shows the browser's message
 * there and moves focus back to the button.
 */
export default function Select({ id, name, value, options, onChange, placeholder = "Select…", required, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  // The highlighted option while open (aria-activedescendant).
  const [active, setActive] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const reduceMotion = useReducedMotion();
  const selected = options.indexOf(value);

  const openList = (at = selected >= 0 ? selected : 0) => {
    setActive(at);
    setOpen(true);
  };
  const pick = (index: number) => {
    onChange(options[index]);
    setOpen(false);
    buttonRef.current?.focus();
  };

  // Close on a press anywhere outside.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    const keys: Record<string, () => void> = open
      ? {
          ArrowDown: () => setActive((a) => Math.min(a + 1, last)),
          ArrowUp: () => setActive((a) => Math.max(a - 1, 0)),
          Home: () => setActive(0),
          End: () => setActive(last),
          PageDown: () => setActive(last),
          PageUp: () => setActive(0),
          Enter: () => pick(active),
          " ": () => pick(active),
          Escape: () => setOpen(false),
        }
      : {
          ArrowDown: () => openList(),
          ArrowUp: () => openList(),
          Enter: () => openList(),
          " ": () => openList(),
          Home: () => openList(0),
          End: () => openList(last),
        };
    if (event.key === "Tab" && open) {
      setOpen(false);
      return;
    }
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
      return;
    }
    // Type to jump: the next option (after the current one) starting with that letter.
    if (event.key.length === 1 && /\S/.test(event.key)) {
      const from = open ? active : Math.max(selected, 0);
      const letter = event.key.toLowerCase();
      for (let step = 1; step <= options.length; step++) {
        const i = (from + step) % options.length;
        if (options[i].toLowerCase().startsWith(letter)) {
          if (open) setActive(i);
          else onChange(options[i]);
          break;
        }
      }
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-required={required || undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`w-full flex items-center justify-between gap-3 px-3 py-2 border border-gray-300 rounded-md bg-white text-left text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer ${
          value ? "text-gray-900" : "text-gray-400"
        }`}
      >
        <span className="truncate">{value || placeholder}</span>
        {/* The FAQ's chevron: points down, and up while open. */}
        <svg
          className={`shrink-0 text-gray-500 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* Carries the value into the form, and lets `required` stop an empty submit. It can't
          be seen or clicked; when the browser focuses it to show its message, focus goes on to
          the button. */}
      <input
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={value}
        required={required}
        onChange={() => {}}
        onFocus={() => buttonRef.current?.focus()}
        className="absolute inset-x-0 bottom-0 h-px w-full opacity-0 pointer-events-none"
      />

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            aria-labelledby={id}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: [0, 0, 0.2, 1] }}
            className="absolute z-30 left-0 right-0 top-full mt-1.5 py-1.5 bg-white border border-gray-200 rounded-md shadow-lg overflow-hidden"
          >
            {options.map((option, i) => (
              <li
                key={option}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === selected}
                // Keeps focus on the button, so the keyboard keeps working after a click.
                onPointerDown={(event) => event.preventDefault()}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(i)}
                className={`flex items-center justify-between gap-3 px-3 py-2 text-lg cursor-pointer select-none ${
                  i === active ? "bg-gray-100" : ""
                } ${i === selected ? "font-medium text-gray-900" : "text-gray-700"}`}
              >
                {option}
                {i === selected && (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
