import Link from "next/link";
import { getLocale } from "@/lib/settings";

export default async function NotFound() {
  const { t } = await getLocale();
  return (
    <div className="empty">
      <h1>{t.notFoundTitle}</h1>
      <p>
        {t.notFoundText} <Link href="/">{t.backToBlog}</Link>
      </p>
    </div>
  );
}
