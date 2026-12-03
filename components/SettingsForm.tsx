"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { saveSiteSettings } from "@/app/admin/actions";
import { LANGUAGES, formatDate, dictionary, type Lang } from "@/lib/i18n";
import { SaveShortcutHint, useSaveShortcut } from "./useSaveShortcut";

type Settings = { siteName: string; tagline: string; language: Lang };

export default function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, saving] = useActionState(saveSiteSettings, {});
  const [values, setValues] = useState(settings);
  const [saved, setSaved] = useState(settings);
  const submitted = useRef(settings);
  const formRef = useRef<HTMLFormElement>(null);
  useSaveShortcut(() => {
    if (!saving) formRef.current?.requestSubmit();
  });
  useEffect(() => {
    if (state.savedAt) setSaved(submitted.current);
  }, [state]);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  const set = (key: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  // A small preview of what readers will see in the chosen language.
  const t = dictionary(values.language);
  const sample = `${formatDate(new Date().toISOString(), values.language)} · ${t.minRead(5)} · ${t.postCount(3)}`;

  return (
    <form ref={formRef} action={action} className="form editor" onSubmit={() => (submitted.current = values)}>
      <label>
        Blog name <small>(logo, browser tabs, link previews, RSS feed)</small>
        <input name="siteName" value={values.siteName} onChange={set("siteName")} required maxLength={60} />
      </label>
      <label>
        Tagline <small>(under the name on the home page; also the description search engines show)</small>
        <input name="tagline" value={values.tagline} onChange={set("tagline")} maxLength={200} placeholder="Notes, guides and stories about technology." />
      </label>

      <fieldset className="field choice">
        <legend>Language for readers</legend>
        <small>Dates, buttons and labels on the public site. The admin panel stays in English. Your posts aren&apos;t translated.</small>
        <div className="choice-options">
          {(Object.keys(LANGUAGES) as Lang[]).map((lang) => (
            <label key={lang} className="checkbox">
              <input type="radio" name="language" value={lang} checked={values.language === lang} onChange={set("language")} />
              {LANGUAGES[lang].name}
            </label>
          ))}
        </div>
        <small className="sample">Example: {sample}</small>
      </fieldset>

      {state.error && <p className="error">{state.error}</p>}
      <div className="actions editor-actions">
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
        <Link href="/admin" className="btn wide-only">
          Back to posts
        </Link>
        <span className={`autosave-status ${dirty ? "dirty" : state.savedAt ? "saved" : ""}`} role="status" aria-live="polite">
          <span className="dot" aria-hidden="true" />
          {dirty ? "Unsaved changes" : state.savedAt ? "Saved. Changes are live" : "No changes"}
        </span>
        <SaveShortcutHint action="saves" />
      </div>
    </form>
  );
}
