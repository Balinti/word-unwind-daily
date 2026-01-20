'use client';

import Link from 'next/link';
import { GoogleAuth } from './GoogleAuth';

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-night-950/80 backdrop-blur-sm border-b border-calm-100 dark:border-night-800">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl">🌿</span>
          <span className="font-semibold text-night-800 dark:text-calm-100 hidden sm:inline">
            Word Unwind
          </span>
        </Link>

        <nav className="flex items-center gap-4">
          <Link
            href="/rituals"
            className="text-sm font-medium text-night-600 dark:text-calm-300
                       hover:text-night-800 dark:hover:text-calm-100
                       transition-colors duration-200"
          >
            Rituals
          </Link>
          <GoogleAuth />
        </nav>
      </div>
    </header>
  );
}
