import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/images/logo.png" alt="" width={48} height={48} className="rounded-xl" />
          <h1 className="mt-4 text-xl font-semibold">RecoverX admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to see download statistics.</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
