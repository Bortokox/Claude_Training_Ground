/**
 * Text readers see, in each language the blog can be shown in. The language
 * is picked on the admin Settings page. The admin panel itself stays in English.
 *
 * Used on the server (pages) and in the browser (buttons), so no server-only code here.
 */

export const LANGUAGES = {
  en: { name: "English", locale: "en-US", openGraph: "en_US" },
  pl: { name: "Polski", locale: "pl-PL", openGraph: "pl_PL" },
} as const;

export type Lang = keyof typeof LANGUAGES;

export const isLang = (value: unknown): value is Lang => typeof value === "string" && value in LANGUAGES;

/** Polish has three plural forms: 1 wpis, 2 wpisy, 5 wpisów. */
function plPlural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const tens = n % 100;
  return n % 10 >= 2 && n % 10 <= 4 && (tens < 12 || tens > 14) ? few : many;
}

const en = {
  skipToContent: "Skip to content",
  about: "About",
  searchButton: "Search (press /)",
  switchToLight: "Switch to light mode",
  switchToDark: "Switch to dark mode",
  lightMode: "Light mode",
  darkMode: "Dark mode",
  rssFeed: "RSS feed",
  tags: "Tags",

  noPostsYet: "No posts yet.",
  pageOf: (page: number, pages: number) => `Page ${page} of ${pages}`,
  allPostsPage: (page: number) => `All posts, page ${page}`,
  pages: "Pages",
  page: (n: number) => `Page ${n}`,
  newer: "← Newer",
  older: "Older →",

  minRead: (n: number) => `${n} min read`,
  allPosts: "← All posts",
  draftBadge: "Draft — only you can see this",
  relatedPosts: "Related posts",
  moreFrom: (site: string) => `More from ${site}`,
  onThisPage: "On this page",
  tableOfContents: "Table of contents",
  linkToSection: "Link to this section",
  copyCode: "Copy code",
  copy: "Copy",
  copied: "Copied!",
  share: "Share",
  copyLink: "Copy link",
  linkCopied: "Link copied!",
  sharePost: "Share this post",
  backToTop: "Back to top",

  postCount: (n: number) => `${n} ${n === 1 ? "post" : "posts"}`,
  tagDescription: (tag: string, site: string) => `Posts tagged #${tag} on ${site}.`,

  search: "Search",
  searchTitle: (q: string) => `Search: ${q}`,
  searchPlaceholder: "Search posts, tags, code…",
  searchLabel: "Search posts",
  searching: "Searching",
  quote: (q: string) => `“${q}”`,
  noMatchBefore: "No posts match",
  noMatchAfter: "Try fewer or different words.",
  resultCount: (n: number) => `${n} ${n === 1 ? "result" : "results"} for`,
  browseByTag: "Or browse by tag",

  notFoundTitle: "Not found",
  notFoundText: "That page doesn't exist.",
  backToBlog: "Back to the blog",
  errorTitle: "Something went wrong",
  errorText: "This page couldn't be loaded. It may be a temporary problem, so try again in a moment.",
  tryAgain: "Try again",
  errorCode: "Error code",
};

export type Dictionary = typeof en;

const pl: Dictionary = {
  skipToContent: "Przejdź do treści",
  about: "O mnie",
  searchButton: "Szukaj (naciśnij /)",
  switchToLight: "Włącz jasny motyw",
  switchToDark: "Włącz ciemny motyw",
  lightMode: "Jasny motyw",
  darkMode: "Ciemny motyw",
  rssFeed: "Kanał RSS",
  tags: "Tagi",

  noPostsYet: "Nie ma jeszcze wpisów.",
  pageOf: (page, pages) => `Strona ${page} z ${pages}`,
  allPostsPage: (page) => `Wszystkie wpisy, strona ${page}`,
  pages: "Strony",
  page: (n) => `Strona ${n}`,
  newer: "← Nowsze",
  older: "Starsze →",

  minRead: (n) => `${n} min czytania`,
  allPosts: "← Wszystkie wpisy",
  draftBadge: "Szkic — widzisz go tylko Ty",
  relatedPosts: "Podobne wpisy",
  moreFrom: (site) => `Więcej z ${site}`,
  onThisPage: "Na tej stronie",
  tableOfContents: "Spis treści",
  linkToSection: "Link do tej sekcji",
  copyCode: "Kopiuj kod",
  copy: "Kopiuj",
  copied: "Skopiowano!",
  share: "Udostępnij",
  copyLink: "Kopiuj link",
  linkCopied: "Skopiowano link!",
  sharePost: "Udostępnij ten wpis",
  backToTop: "Powrót na górę",

  postCount: (n) => `${n} ${plPlural(n, "wpis", "wpisy", "wpisów")}`,
  tagDescription: (tag, site) => `Wpisy z tagiem #${tag} na ${site}.`,

  search: "Szukaj",
  searchTitle: (q) => `Szukaj: ${q}`,
  searchPlaceholder: "Szukaj we wpisach, tagach, kodzie…",
  searchLabel: "Szukaj wpisów",
  searching: "Szukam",
  quote: (q) => `„${q}”`,
  noMatchBefore: "Brak wpisów dla",
  noMatchAfter: "Spróbuj użyć mniej lub innych słów.",
  resultCount: (n) => `${n} ${plPlural(n, "wynik", "wyniki", "wyników")} dla`,
  browseByTag: "Albo przeglądaj według tagów",

  notFoundTitle: "Nie znaleziono",
  notFoundText: "Ta strona nie istnieje.",
  backToBlog: "Wróć do bloga",
  errorTitle: "Coś poszło nie tak",
  errorText: "Nie udało się wczytać tej strony. To może być chwilowy problem, spróbuj ponownie za moment.",
  tryAgain: "Spróbuj ponownie",
  errorCode: "Kod błędu",
};

const DICTIONARIES: Record<Lang, Dictionary> = { en, pl };

export const dictionary = (lang: Lang) => DICTIONARIES[lang] ?? en;

/** "December 3, 2026" / "3 grudnia 2026" */
export function formatDate(iso: string, lang: Lang = "en") {
  return new Date(iso).toLocaleDateString(LANGUAGES[lang].locale, { year: "numeric", month: "long", day: "numeric" });
}
