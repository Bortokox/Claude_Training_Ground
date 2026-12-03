import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, isPasswordConfigured } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Admin login" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");

  return (
    <div className="login">
      <h1>Admin login</h1>
      {isPasswordConfigured() ? (
        <LoginForm />
      ) : (
        <p className="error">
          No admin password is set. Add <code>ADMIN_PASSWORD</code> to a <code>.env.local</code> file
          and restart the server.
        </p>
      )}
    </div>
  );
}
