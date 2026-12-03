"use client";

import { createContext, useContext } from "react";
import { dictionary, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("en");

/** Makes the blog's language available to buttons and other browser-side parts. */
export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

export function useT() {
  return dictionary(useContext(LangContext));
}
