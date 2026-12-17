import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export interface LocaleSwitchProps {
  enabledLanguages: Array<{
    languageTag: string;
    label: string;
    href: string;
  }>;
  currentLanguage: {
    label: string;
    languageTag: string;
  };
  ariaLabel: string;
  onLocaleSelect?: (languageTag: string) => void;
}

export const getLocaleTriggerLabel = (languageTag: string) => {
  const normalized = languageTag.trim().toLowerCase();
  if (normalized === "zh" || normalized.startsWith("zh-")) return "中";
  return normalized.split("-")[0].toUpperCase();
};

export const LocaleSwitch = ({
  enabledLanguages,
  currentLanguage,
  ariaLabel,
  onLocaleSelect
}: LocaleSwitchProps) => {
  if (enabledLanguages.length <= 1) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-1" asChild>
        <Button
          variant="ghost"
          size="icon"
          className="auth-control size-9 shrink-0 rounded-full bg-transparent p-0 text-sm font-semibold uppercase shadow-none hover:bg-primary/10 focus:outline-none focus-visible:border-transparent focus-visible:ring-0 focus-visible:ring-offset-0 data-[state=open]:bg-primary/10"
          aria-label={ariaLabel}
        >
          <span>{getLocaleTriggerLabel(currentLanguage.languageTag)}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        {enabledLanguages.map(({ languageTag, label, href }, i) => (
          <DropdownMenuItem key={languageTag} asChild>
            {onLocaleSelect !== undefined ? (
              <button
                type="button"
                role="menuitem"
                id={`language-${i + 1}`}
                onClick={() => onLocaleSelect(languageTag)}
              >
                {label}
              </button>
            ) : (
              <a href={href} role="menuitem" id={`language-${i + 1}`}>
                {label}
              </a>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
