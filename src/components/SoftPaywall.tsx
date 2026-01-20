'use client';

import { useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { signInWithGoogle } from '@/lib/supabase-auth';

interface Ritual {
  id: string;
  name: string;
  description: string;
  premium: boolean;
}

interface SoftPaywallProps {
  ritual?: Ritual | null;
  onClose: () => void;
  onContinueFree: () => void;
}

export function SoftPaywall({ ritual, onClose, onContinueFree }: SoftPaywallProps) {
  const [loading, setLoading] = useState(false);
  const { user } = useGameStore();

  const handleUpgrade = async () => {
    const priceId = process.env.NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID;

    if (!priceId) {
      // No price configured, show coming soon message
      alert('Premium features coming soon!');
      return;
    }

    if (!user) {
      // Need to sign in first
      await signInWithGoogle();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId }),
      });

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error('Checkout error:', error);
    } finally {
      setLoading(false);
    }
  };

  const isPremiumConfigured = !!process.env.NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-night-950/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-night-900 rounded-2xl shadow-xl max-w-md w-full p-6 animate-slide-up">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-night-400 hover:text-night-600 dark:hover:text-calm-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Content */}
        <div className="text-center">
          <div className="text-4xl mb-4">✨</div>

          {ritual ? (
            <>
              <h2 className="text-xl font-bold text-night-900 dark:text-calm-50 mb-2">
                {ritual.name} is a Premium Ritual
              </h2>
              <p className="text-night-500 dark:text-calm-400 mb-6">
                Unlock the full library of calming rituals for a one-time purchase.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-night-900 dark:text-calm-50 mb-2">
                Save Your Progress
              </h2>
              <p className="text-night-500 dark:text-calm-400 mb-6">
                Sign in to sync your progress across devices and unlock premium rituals.
              </p>
            </>
          )}

          {/* Benefits */}
          <div className="text-left mb-6 space-y-3">
            <Benefit text="Unlimited access to all rituals" />
            <Benefit text="Cloud sync across all devices" />
            <Benefit text="New rituals added regularly" />
            <Benefit text="Support indie development" />
          </div>

          {/* Actions */}
          <div className="space-y-3">
            {isPremiumConfigured ? (
              <button
                onClick={handleUpgrade}
                disabled={loading}
                className="w-full py-3 px-4 bg-calm-500 hover:bg-calm-600 text-white font-medium rounded-xl transition-colors disabled:opacity-50"
              >
                {loading ? 'Loading...' : 'Unlock Premium Library'}
              </button>
            ) : (
              <div className="py-3 px-4 bg-calm-100 dark:bg-night-800 text-calm-700 dark:text-calm-300 font-medium rounded-xl">
                Premium coming soon
              </div>
            )}

            <button
              onClick={onContinueFree}
              className="w-full py-3 px-4 text-night-600 dark:text-calm-300 hover:text-night-800 dark:hover:text-calm-100 font-medium transition-colors"
            >
              Continue with free rituals
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Benefit({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3">
      <svg className="w-5 h-5 text-calm-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      <span className="text-sm text-night-600 dark:text-calm-300">{text}</span>
    </div>
  );
}

// Sign-up prompt shown after completing a ritual
export function SignUpPrompt({ onClose }: { onClose: () => void }) {
  const handleSignIn = async () => {
    await signInWithGoogle();
    onClose();
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 max-w-md mx-auto animate-slide-up">
      <div className="bg-white dark:bg-night-900 rounded-2xl shadow-xl p-4 border border-calm-100 dark:border-night-700">
        <div className="flex items-start gap-4">
          <div className="text-2xl">💾</div>
          <div className="flex-1">
            <h3 className="font-semibold text-night-800 dark:text-calm-100 mb-1">
              Save your progress?
            </h3>
            <p className="text-sm text-night-500 dark:text-calm-400 mb-3">
              Create a free account to sync across devices.
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleSignIn}
                className="px-4 py-2 text-sm font-medium bg-calm-500 hover:bg-calm-600 text-white rounded-lg transition-colors"
              >
                Sign in with Google
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-night-500 dark:text-calm-400 hover:text-night-700 dark:hover:text-calm-200"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
