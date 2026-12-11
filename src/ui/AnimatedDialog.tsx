"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";

type Props = Omit<
  ComponentPropsWithoutRef<"dialog">,
  "open" | "onCancel" | "onClose"
> & {
  open: boolean;
  onRequestClose: () => void;
  onExited?: () => void;
};

export function AnimatedDialog({
  open,
  onRequestClose,
  onExited,
  className,
  children,
  ...props
}: Props) {
  const node = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const overflow = useRef<string | null>(null);
  const callbacks = useRef({ onExited });
  callbacks.current = { onExited };
  const [phase, setPhase] = useState("closed");
  const release = useCallback(() => {
    if (overflow.current !== null) {
      document.body.style.overflow = overflow.current;
      overflow.current = null;
    }
  }, []);
  const finish = useCallback(() => {
    if (overflow.current === null) return;
    node.current?.close();
    release();
    setPhase("closed");
    if (trigger.current?.isConnected)
      trigger.current.focus({ preventScroll: true });
    const exited = callbacks.current.onExited;
    if (exited) queueMicrotask(exited);
  }, [release]);
  useLayoutEffect(() => {
    const element = node.current;
    if (!element) return;
    if (open) {
      if (!element.open) {
        trigger.current = document.activeElement as HTMLElement;
        overflow.current = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        element.showModal();
      }
      setPhase("open");
    } else if (element.open) {
      const css = getComputedStyle(element);
      element.style.setProperty("--menu-exit-opacity", css.opacity);
      element.style.setProperty("--menu-exit-transform", css.transform);
      element.style.setProperty(
        "--veil-exit-opacity",
        getComputedStyle(element, "::backdrop").opacity,
      );
      setPhase("closing");
    }
  }, [open]);
  useEffect(() => {
    if (phase !== "closing") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) {
      finish();
      return;
    }
    const timeout = window.setTimeout(finish, 300);
    media.addEventListener("change", finish);
    return () => {
      clearTimeout(timeout);
      media.removeEventListener("change", finish);
    };
  }, [phase, finish]);
  useEffect(() => {
    const element = node.current;
    return () => {
      element?.close();
      release();
    };
  }, [release]);
  return (
    <dialog
      {...props}
      ref={node}
      className={`motionDialog ${className ?? ""}`}
      data-phase={phase}
      onClose={() => {
        if (open) onRequestClose();
        finish();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (phase !== "closing") onRequestClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (phase !== "closing") onRequestClose();
      }}
      onAnimationEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          phase === "closing" &&
          ["menuSoftOut", "dialogSoftOut"].includes(event.animationName)
        )
          finish();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || phase === "closing") return;
        const r = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
        )
          onRequestClose();
      }}
    >
      {children}
    </dialog>
  );
}
