import { createContext, useContext } from "react";

export type LocaleOverride = {
  languageTag: string;
  setLanguageTag: (languageTag: string) => void;
};

export const LocaleOverrideContext = createContext<LocaleOverride | null>(null);

export const useLocaleOverride = () => useContext(LocaleOverrideContext);
