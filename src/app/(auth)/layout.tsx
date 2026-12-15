import Link from "next/link";
import { TempWordmark } from "@/components/brand/TempWordmark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="signal-grid flex min-h-dvh flex-col">
      <header className="px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Everse home">
          <TempWordmark />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className="chamfer w-full max-w-md border border-line bg-raised p-6 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
