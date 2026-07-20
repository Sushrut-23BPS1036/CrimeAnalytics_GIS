import { Link } from "react-router-dom";
import { ShieldHalf } from "lucide-react";
import { SearchBar } from "@/components/dashboard/SearchBar";
import { ThemeToggle } from "@/components/common/ThemeToggle";

const NAV_LINKS = [
  { href: "/map", label: "Map" },
  { href: "/analytics", label: "Analytics" },
  { href: "/predictions", label: "Predictions" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-lg bg-primary p-1.5 text-primary-foreground">
              <ShieldHalf className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">
              Chennai Crime Analytics
            </span>
          </Link>
          <nav className="hidden gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <SearchBar />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
