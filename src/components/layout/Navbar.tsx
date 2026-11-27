'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Sparkles, Home, LayoutDashboard, FileText } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';

interface NavLink {
  label: string;
  href: string;
  icon: React.ElementType;
}

const navLinks: NavLink[] = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'AI Summarizer', href: '/dashboard/summarizer', icon: FileText },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  // Close mobile menu on route change
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isLinkActive = (href: string) => {
    if (href === '/') {
      return pathname === '/';
    }
    if (href === '/dashboard') {
      return pathname === '/dashboard';
    }
    return pathname?.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/85 backdrop-blur-md transition-colors select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* LEFT: Logo & Brand Name with Subtitle */}
        <div className="flex items-center shrink-0">
          <Logo href="/" size="sm" />
        </div>

        {/* CENTER: Navigation Links (Desktop) */}
        <nav className="hidden md:flex items-center space-x-1.5 bg-muted/40 p-1.5 rounded-2xl border border-border/60">
          {navLinks.map((link) => {
            const active = isLinkActive(link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={true}
                className={`relative flex items-center space-x-2 px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-purple-600/10 text-purple-700 dark:text-purple-300 font-bold border border-purple-500/30 shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    active ? 'text-purple-600 dark:text-purple-400' : 'text-muted-foreground'
                  }`}
                />
                <span>{link.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-purple-600 dark:bg-purple-400 rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* RIGHT: Theme Toggle & New Summary Button */}
        <div className="flex items-center space-x-2.5">
          <ThemeToggle />

          <Link href="/dashboard/summarizer" prefetch={true} className="hidden sm:inline-flex">
            <Button
              size="sm"
              className="space-x-1.5 text-xs font-bold shadow-md shadow-purple-500/20 bg-gradient-to-r from-purple-600 via-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl px-3.5 h-9 active:scale-[0.98] transition-transform"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>New Summary</span>
            </Button>
          </Link>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 transition-colors"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* MOBILE COLLAPSIBLE MENU */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border/80 bg-background/95 backdrop-blur-xl px-4 pt-3 pb-5 space-y-3 shadow-xl transition-all animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="space-y-1">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={true}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-purple-600/10 text-purple-700 dark:text-purple-300 font-bold border border-purple-500/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-purple-600 dark:text-purple-400' : 'text-muted-foreground'
                    }`}
                  />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border/60">
            <Link
              href="/dashboard/summarizer"
              prefetch={true}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full"
            >
              <Button
                size="sm"
                className="w-full space-x-2 text-xs font-bold shadow-md shadow-purple-500/20 bg-gradient-to-r from-purple-600 via-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl h-10"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>New Summary</span>
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
