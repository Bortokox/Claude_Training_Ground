import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getAboutPage } from "@/lib/about";
import AboutEditor from "@/components/AboutEditor";

export const metadata: Metadata = { title: "Edit About page" };
export const dynamic = "force-dynamic";

export default async function EditAboutPage() {
  await requireAdmin();
  return (
    <div className="admin">
      <h1>About page</h1>
      <AboutEditor page={await getAboutPage()} />
    </div>
  );
}
