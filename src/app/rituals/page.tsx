'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import ritualsData from '@/data/rituals.json';
import { useGameStore } from '@/stores/gameStore';
import { getProgress } from '@/lib/storage';
import { SoftPaywall } from '@/components/SoftPaywall';

type Category = typeof ritualsData.categories[number];
type Ritual = typeof ritualsData.rituals[number];

export default function RitualsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [selectedPremiumRitual, setSelectedPremiumRitual] = useState<Ritual | null>(null);

  const { sessionsCompleted, favorites, toggleFavorite, user } = useGameStore();

  const filteredRituals = useMemo(() => {
    if (!selectedCategory) return ritualsData.rituals;
    return ritualsData.rituals.filter(r => r.category === selectedCategory);
  }, [selectedCategory]);

  const handleRitualClick = (ritual: Ritual) => {
    // Check if premium and user hasn't purchased
    if (ritual.premium) {
      setSelectedPremiumRitual(ritual);
      setShowPaywall(true);
      return;
    }

    // Check if soft paywall should show (after 2 sessions, not logged in)
    const progress = getProgress();
    if (progress.sessionsCompleted >= 2 && !user) {
      // Show soft paywall occasionally but allow through
      // For now, always allow free rituals
    }
  };

  const getCategoryById = (id: string): Category | undefined => {
    return ritualsData.categories.find(c => c.id === id);
  };

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-night-900 dark:text-calm-50 mb-2">
            Choose Your Ritual
          </h1>
          <p className="text-night-500 dark:text-calm-400">
            Select a category and find your moment of calm
          </p>
        </div>

        {/* Categories */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              selectedCategory === null
                ? 'bg-calm-500 text-white'
                : 'bg-calm-100 dark:bg-night-800 text-night-700 dark:text-calm-200 hover:bg-calm-200 dark:hover:bg-night-700'
            }`}
          >
            All
          </button>
          {ritualsData.categories.map(category => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                selectedCategory === category.id
                  ? 'bg-calm-500 text-white'
                  : 'bg-calm-100 dark:bg-night-800 text-night-700 dark:text-calm-200 hover:bg-calm-200 dark:hover:bg-night-700'
              }`}
            >
              <span>{category.icon}</span>
              <span>{category.name}</span>
            </button>
          ))}
        </div>

        {/* Progress indicator */}
        {sessionsCompleted > 0 && (
          <div className="text-center mb-6">
            <p className="text-sm text-night-400 dark:text-night-500">
              {sessionsCompleted} ritual{sessionsCompleted !== 1 ? 's' : ''} completed
            </p>
          </div>
        )}

        {/* Rituals Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRituals.map(ritual => {
            const category = getCategoryById(ritual.category);
            const isFavorite = favorites.includes(ritual.id);

            return (
              <div
                key={ritual.id}
                className="relative group bg-white dark:bg-night-900 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden"
              >
                {/* Premium badge */}
                {ritual.premium && (
                  <div className="absolute top-3 right-3 z-10">
                    <span className="px-2 py-1 text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full">
                      Premium
                    </span>
                  </div>
                )}

                {/* Favorite button */}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    toggleFavorite(ritual.id);
                  }}
                  className="absolute top-3 left-3 z-10 p-2 rounded-full bg-white/80 dark:bg-night-800/80 backdrop-blur-sm hover:bg-white dark:hover:bg-night-700 transition-colors"
                >
                  {isFavorite ? (
                    <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-night-300 dark:text-night-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  )}
                </button>

                {ritual.premium ? (
                  <button
                    onClick={() => handleRitualClick(ritual)}
                    className="block w-full text-left p-6 pt-12"
                  >
                    <RitualContent ritual={ritual} category={category} />
                  </button>
                ) : (
                  <Link href={`/play/${ritual.id}`} className="block p-6 pt-12">
                    <RitualContent ritual={ritual} category={category} />
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        {/* Empty state for favorites filter */}
        {filteredRituals.length === 0 && (
          <div className="text-center py-12">
            <p className="text-night-400 dark:text-night-500">
              No rituals found in this category
            </p>
          </div>
        )}
      </div>

      {/* Soft Paywall Modal */}
      {showPaywall && (
        <SoftPaywall
          ritual={selectedPremiumRitual}
          onClose={() => {
            setShowPaywall(false);
            setSelectedPremiumRitual(null);
          }}
          onContinueFree={() => {
            setShowPaywall(false);
            setSelectedPremiumRitual(null);
          }}
        />
      )}
    </div>
  );
}

function RitualContent({ ritual, category }: { ritual: Ritual; category?: Category }) {
  return (
    <>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg">{category?.icon}</span>
        <span className="text-xs font-medium text-night-400 dark:text-night-500 uppercase tracking-wider">
          {category?.name}
        </span>
      </div>
      <h3 className="text-lg font-semibold text-night-800 dark:text-calm-100 mb-1">
        {ritual.name}
      </h3>
      <p className="text-sm text-night-500 dark:text-calm-400 mb-3">
        {ritual.description}
      </p>
      <div className="flex items-center gap-2 text-xs text-night-400 dark:text-night-500">
        <span className="px-2 py-1 bg-calm-50 dark:bg-night-800 rounded">
          {ritual.difficulty}
        </span>
        <span className="px-2 py-1 bg-calm-50 dark:bg-night-800 rounded">
          {ritual.words.length} words
        </span>
      </div>
    </>
  );
}
