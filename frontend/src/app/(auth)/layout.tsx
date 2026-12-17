import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="flex h-14 items-center justify-between border-b px-6">
        <Link href="/login" className="text-lg font-bold">
          Leave Management System
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/login" className="hover:underline">
            Sign in
          </Link>
          <Link href="/register">
            <Button>Register</Button>
          </Link>
          <ThemeToggle />
        </nav>
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
