import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

const IMAGE_LINK =
  "https://img.magnific.com/free-vector/geometrical-colorful-design-background-wallpaper_474888-5511.jpg?t=st=1797576909~exp=1797580509~hmac=2742a847e60679cbc65e850a843ebfbf2db1640afaad5f5514b24921848809ad&w=1480";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-muted/70 from-primary/15 via-muted to-secondary flex min-h-dvh w-full items-center justify-center bg-linear-to-br p-4">
      <div className="bg-card ring-border/70 grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-4xl ring-1 lg:min-h-155 lg:grid-cols-2">
        {/* Left */}
        <div className="flex flex-col justify-between p-6 lg:p-10">
          <header className="flex items-center justify-between">
            <Link href="/login" className="text-xl font-bold">
              Leave Management
            </Link>
            <ThemeToggle />
          </header>

          <main className="my-auto flex w-full items-center justify-center py-8">
            <div className="w-full max-w-sm">{children}</div>
          </main>
        </div>

        {/* Right  */}
        <div className="hidden p-3.5 lg:block">
          <div className="bg-muted relative h-full w-full overflow-hidden rounded-3xl">
            <Image
              src={IMAGE_LINK}
              alt="Leave Management Image"
              fill
              priority
              sizes="50vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
