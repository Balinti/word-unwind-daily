import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Hero Section */}
      <div className="text-center max-w-2xl mx-auto animate-fade-in">
        <h1 className="text-4xl sm:text-5xl font-bold text-night-900 dark:text-calm-50 mb-4">
          A shutdown ritual for tired eyes.
        </h1>

        <p className="text-lg sm:text-xl text-night-600 dark:text-calm-300 mb-8">
          Wind down your day with a gentle word-find puzzle.
          <br />
          <span className="text-calm-500">No timers. No streaks. No pressure.</span>
        </p>

        <Link
          href="/rituals"
          className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold
                     bg-calm-500 hover:bg-calm-600 text-white rounded-xl
                     shadow-lg hover:shadow-xl transition-all duration-300
                     hover:scale-[1.02] active:scale-[0.98]"
        >
          <span>Try it now</span>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>

        <p className="mt-4 text-sm text-night-400 dark:text-night-500">
          No account needed • Just start playing
        </p>
      </div>

      {/* Features */}
      <div className="mt-20 grid sm:grid-cols-3 gap-8 max-w-4xl mx-auto animate-slide-up">
        <FeatureCard
          icon="🎵"
          title="Reactive Audio"
          description="Ambient sounds that gently evolve as you find words"
        />
        <FeatureCard
          icon="🌙"
          title="Calm Experience"
          description="Designed for tired eyes and weary minds"
        />
        <FeatureCard
          icon="✨"
          title="No Pressure"
          description="Take your time—there's no score, no timer"
        />
      </div>

      {/* Categories Preview */}
      <div className="mt-20 text-center">
        <h2 className="text-2xl font-semibold text-night-800 dark:text-calm-100 mb-6">
          Choose your ritual
        </h2>
        <div className="flex flex-wrap justify-center gap-4">
          <CategoryPill icon="🌿" label="Unwind" />
          <CategoryPill icon="✨" label="Reset" />
          <CategoryPill icon="🌙" label="Sleep Transition" />
        </div>
      </div>

      {/* Gentle CTA */}
      <div className="mt-20 text-center">
        <p className="text-night-500 dark:text-night-400 mb-4">
          Ready to unwind?
        </p>
        <Link
          href="/rituals"
          className="inline-flex items-center gap-2 px-6 py-3 text-md font-medium
                     text-calm-600 dark:text-calm-400 hover:text-calm-700 dark:hover:text-calm-300
                     border-2 border-calm-300 dark:border-calm-700 rounded-lg
                     hover:border-calm-400 dark:hover:border-calm-600
                     transition-colors duration-200"
        >
          Browse all rituals
        </Link>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="text-center p-6 rounded-2xl bg-white/50 dark:bg-night-900/50 backdrop-blur-sm">
      <div className="text-4xl mb-3">{icon}</div>
      <h3 className="text-lg font-semibold text-night-800 dark:text-calm-100 mb-2">{title}</h3>
      <p className="text-sm text-night-500 dark:text-calm-400">{description}</p>
    </div>
  );
}

function CategoryPill({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="px-4 py-2 rounded-full bg-calm-100 dark:bg-night-800 text-night-700 dark:text-calm-200 flex items-center gap-2">
      <span>{icon}</span>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
