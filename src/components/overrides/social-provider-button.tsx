import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { getProviderIcon } from "./provider-icons";
import { cn } from "@/lib/utils";

type SocialProviderButtonProps = {
  alias: string;
  displayName: string;
  loginUrl: string;
  id?: string;
};

// Icon slot (w-5) + gap-2.5 + breathing room on both sides of the centered group.
const LABEL_MAX_WIDTH = "calc(100% - 62px)";

type SocialProviderButtonGroupContextValue = {
  labelWidth: number | null;
  registerLabelWidth: (key: string, width: number) => void;
  unregisterLabelWidth: (key: string) => void;
};

const noop = () => {};

const SocialProviderButtonGroupContext = createContext<SocialProviderButtonGroupContextValue>({
  labelWidth: null,
  registerLabelWidth: noop,
  unregisterLabelWidth: noop,
});

export function SocialProviderButtonGroup({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [labelWidths, setLabelWidths] = useState<Record<string, number>>({});

  const registerLabelWidth = useCallback((key: string, width: number) => {
    setLabelWidths(previous =>
      previous[key] === width ? previous : { ...previous, [key]: width }
    );
  }, []);

  const unregisterLabelWidth = useCallback((key: string) => {
    setLabelWidths(previous => {
      if (!(key in previous)) {
        return previous;
      }
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }, []);

  const labelWidth = useMemo(() => {
    const widths = Object.values(labelWidths);
    return widths.length > 0 ? Math.ceil(Math.max(...widths)) : null;
  }, [labelWidths]);

  return (
    <SocialProviderButtonGroupContext.Provider
      value={{ labelWidth, registerLabelWidth, unregisterLabelWidth }}
    >
      <div className={className}>{children}</div>
    </SocialProviderButtonGroupContext.Provider>
  );
}

const getProviderStyles = (alias: string) => {
  const provider = alias.toLowerCase();

  switch (provider) {
    case "google":
      return "hover:bg-[#4285F4]/10 hover:border-[#4285F4]/50 hover:text-[#1A73E8] dark:hover:bg-[#4285F4]/20 dark:hover:text-[#8AB4F8]";
    case "github":
      return "hover:bg-[#181717]/10 hover:border-[#181717]/50 hover:text-[#181717] dark:hover:bg-[#ffffff]/20 dark:hover:text-[#ffffff] dark:hover:border-[#ffffff]/50";
    case "microsoft":
      return "hover:bg-[#F25022]/10 hover:border-[#F25022]/50 hover:text-[#D83B01] dark:hover:bg-[#F25022]/20 dark:hover:text-[#FF8A65]";
    case "facebook":
      return "hover:bg-[#1877F2]/10 hover:border-[#1877F2]/50 hover:text-[#1464CC] dark:hover:bg-[#1877F2]/20 dark:hover:text-[#6AA8FF]";
    case "x":
    case "twitter":
      return "hover:bg-[#536471]/10 hover:border-[#536471]/50 hover:text-[#536471] dark:hover:bg-[#E7E9EA]/10 dark:hover:text-[#E7E9EA] dark:hover:border-[#E7E9EA]/50";
    case "linkedin":
      return "hover:bg-[#0A66C2]/10 hover:border-[#0A66C2]/50 hover:text-[#0A66C2] dark:hover:bg-[#0A66C2]/20 dark:hover:text-[#6AA8FF]";
    case "gitlab":
      return "hover:bg-[#FC6D26]/10 hover:border-[#FC6D26]/50 hover:text-[#C2410C] dark:hover:bg-[#FC6D26]/20 dark:hover:text-[#FDBA74]";
    case "bitbucket":
      return "hover:bg-[#0052CC]/10 hover:border-[#0052CC]/50 hover:text-[#0052CC] dark:hover:bg-[#0052CC]/20";
    case "instagram":
      return "hover:bg-gradient-to-r hover:from-[#E4405F] hover:via-[#FCAF45] hover:to-[#833AB4] hover:border-transparent hover:text-white";
    case "stackoverflow":
      return "hover:bg-[#F48024]/10 hover:border-[#F48024]/50 hover:text-[#C2410C] dark:hover:bg-[#F48024]/20 dark:hover:text-[#FDBA74]";
    case "qq":
      return "hover:bg-[#F5A623]/10 hover:border-[#F5A623]/50 hover:text-[#B45309] dark:hover:bg-[#F5A623]/20 dark:hover:text-[#FBBF24]";
    case "wechat":
    case "weixin":
      return "hover:bg-[#07C160]/10 hover:border-[#07C160]/50 hover:text-[#067647] dark:hover:bg-[#07C160]/20 dark:hover:text-[#34D399]";
    case "openshift":
      return "hover:bg-[#DA2430]/10 hover:border-[#DA2430]/50 hover:text-[#DA2430] dark:hover:bg-[#DA2430]/20 dark:hover:text-[#FF8A80]";
    case "paypal":
      return "hover:bg-[#003087]/10 hover:border-[#003087]/50 hover:text-[#003087] dark:hover:bg-[#003087]/20 dark:hover:text-[#8AB4F8]";
    default:
      return "hover:bg-primary/10 hover:border-primary/50 hover:text-primary";
  }
};

export function SocialProviderButton({ alias, displayName, loginUrl, id }: SocialProviderButtonProps) {
  const { labelWidth, registerLabelWidth, unregisterLabelWidth } = useContext(
    SocialProviderButtonGroupContext
  );
  const measurementKey = useId();
  const rulerRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const ruler = rulerRef.current;
    if (!ruler) {
      return;
    }

    let cancelled = false;
    const reportWidth = () => {
      if (cancelled) {
        return;
      }
      const width = Math.ceil(ruler.getBoundingClientRect().width);
      if (width > 0) {
        registerLabelWidth(measurementKey, width);
      }
    };

    reportWidth();
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(reportWidth);
    observer?.observe(ruler);
    const fontsReady =
      typeof document !== "undefined" && "fonts" in document ? document.fonts.ready : null;
    void fontsReady?.then(reportWidth);

    return () => {
      cancelled = true;
      observer?.disconnect();
      unregisterLabelWidth(measurementKey);
    };
  }, [displayName, measurementKey, registerLabelWidth, unregisterLabelWidth]);

  return (
    <div className="relative w-full min-w-0">
      <Button
        variant="outline"
        type="button"
        className={cn(
          "w-full justify-center transition-all duration-200 group relative overflow-hidden",
          "hover:shadow-md hover:shadow-primary/10",
          getProviderStyles(alias)
        )}
        asChild
      >
        <a href={loginUrl} id={id} className="flex w-full min-w-0 items-center justify-center gap-2.5">
          <span
            data-provider-icon-slot="true"
            className="flex w-5 shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-110"
          >
            {getProviderIcon(alias)}
          </span>
          <span
            data-provider-label="true"
            className="min-w-0 shrink truncate text-center font-medium"
            style={{
              maxWidth: LABEL_MAX_WIDTH,
              ...(labelWidth === null ? {} : { width: `${labelWidth}px` }),
            }}
            title={displayName}
          >
            {displayName}
          </span>
        </a>
      </Button>
      <span
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 h-0 w-0 overflow-hidden"
      >
        <span
          ref={rulerRef}
          data-provider-label-measure="true"
          className="inline-block w-max whitespace-nowrap text-sm font-medium"
        >
          {displayName}
        </span>
      </span>
    </div>
  );
}
