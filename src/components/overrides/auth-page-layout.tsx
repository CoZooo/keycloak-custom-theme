import { ArrowLeft, Lock, User, Shield, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocaleSwitch, LocaleSwitchProps } from "./locale-switch";
import { PropsWithChildren, useLayoutEffect, useRef, useState } from "react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

// Pages that need more than this amount of shrinking are treated as
// long-content pages: keep the text at its normal size and let them scroll.
const MIN_AUTO_FIT_SCALE = 0.95;

export default function AuthPageLayout({
  children,
  clientURL,
  localeOptions
}: PropsWithChildren<{
  clientURL?: string;
  localeOptions: LocaleSwitchProps;
}>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ scale: 1, scrollable: false });

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame || !content) return;

    document.documentElement.classList.add("auth-viewport");
    document.body.classList.add("auth-viewport");

    let animationFrame = 0;

    const measure = () => {
      animationFrame = 0;
      const availableWidth = frame.clientWidth;
      const availableHeight = frame.clientHeight;
      const contentWidth = content.offsetWidth;
      const contentHeight = content.offsetHeight;

      if (
        availableWidth <= 0 ||
        availableHeight <= 0 ||
        contentWidth <= 0 ||
        contentHeight <= 0
      ) {
        return;
      }

      const fitScale = Math.min(
        1,
        availableWidth / contentWidth,
        availableHeight / contentHeight
      );
      const scrollable = fitScale < MIN_AUTO_FIT_SCALE;
      const nextScale = scrollable ? 1 : Math.floor(fitScale * 1000) / 1000;
      setLayout(previous =>
        previous.scale === nextScale && previous.scrollable === scrollable
          ? previous
          : { scale: nextScale, scrollable }
      );
    };

    const scheduleMeasure = () => {
      if (animationFrame !== 0) return;
      animationFrame = window.requestAnimationFrame(measure);
    };

    scheduleMeasure();

    const resizeObserver = new ResizeObserver(scheduleMeasure);
    resizeObserver.observe(frame);
    resizeObserver.observe(content);
    window.addEventListener("resize", scheduleMeasure);
    window.visualViewport?.addEventListener("resize", scheduleMeasure);
    document.fonts?.ready.then(scheduleMeasure).catch(() => {});

    return () => {
      if (animationFrame !== 0) window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      window.visualViewport?.removeEventListener("resize", scheduleMeasure);
      document.documentElement.classList.remove("auth-viewport");
      document.body.classList.remove("auth-viewport");
    };
  }, []);

  useLayoutEffect(() => {
    if (!layout.scrollable && rootRef.current) {
      rootRef.current.scrollTop = 0;
    }
  }, [layout.scrollable]);

  return (
    <div
      ref={rootRef}
      className={cn(
        "auth-view-root relative h-svh bg-card md:bg-transparent",
        layout.scrollable
          ? "overflow-x-hidden overflow-y-auto overscroll-contain"
          : "overflow-hidden"
      )}
    >
      {/* Shared backdrop, kept in place across auth page transitions */}
      <div className="auth-view-backdrop pointer-events-none fixed inset-0 bg-card md:bg-transparent">
        <div className="hidden md:block absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-primary/10 dark:from-primary/10 dark:via-background dark:to-primary/5">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

          {/* Decorative login icons - top only */}
          <div className="absolute inset-0 overflow-hidden">
            <Lock className="absolute top-16 left-16 w-12 h-12 text-primary/5 dark:text-primary/3 rotate-12 animate-[float_6s_ease-in-out_infinite,fadeIn_2s_ease-in_0.5s_forwards]" />
            <User className="absolute top-24 right-20 w-12 h-12 text-primary/5 dark:text-primary/3 -rotate-12 animate-[float_7s_ease-in-out_infinite,fadeIn_2s_ease-in_1s_forwards]" />
            <Shield className="absolute top-20 left-1/3 w-10 h-10 text-primary/5 dark:text-primary/3 rotate-6 animate-[float_8s_ease-in-out_infinite,fadeIn_2s_ease-in_1.5s_forwards]" />
            <KeyRound className="absolute top-32 right-1/4 w-10 h-10 text-primary/5 dark:text-primary/3 -rotate-6 animate-[float_6.5s_ease-in-out_infinite,fadeIn_2s_ease-in_2s_forwards]" />
          </div>
        </div>
      </div>

      {/* Top left back button */}
      {clientURL && (
        <div className="absolute top-4 left-4 z-50">
          <Button
            variant="ghost"
            onClick={() => window.location.replace(clientURL)}
            className="hover:bg-primary/10 transition-all duration-200 hover:scale-105"
          >
            <ArrowLeft className="size-4" />
            <span className="sr-only">Back</span>
          </Button>
        </div>
      )}

      {/* Top right controls */}
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <LocaleSwitch {...localeOptions} />
        <ThemeToggle />
      </div>

      <div className="relative z-10 flex h-full w-full items-center justify-center px-0 pb-3 pt-14 md:px-6 md:pb-4 md:pt-16">
        {/* Pages that nearly fit are scaled down slightly. Long-content pages
            keep normal text size and scroll inside the hidden-scrollbar root. */}
        <div
          ref={frameRef}
          className={cn(
            "flex h-full min-h-0 w-full min-w-0 justify-center",
            layout.scrollable ? "items-start" : "items-center"
          )}
        >
          <div
            ref={contentRef}
            style={layout.scale < 1 ? { transform: `scale(${layout.scale})` } : undefined}
            className={cn(
              "relative flex w-full origin-center flex-col gap-4 px-0 md:max-w-lg md:px-6 lg:px-12",
              layout.scrollable && "pb-3 md:pb-4"
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
