'use client';

import { useEffect } from 'react';
import { useGameStore } from '@/stores/gameStore';

export function StoreInitializer() {
  const initializeFromStorage = useGameStore((state) => state.initializeFromStorage);

  useEffect(() => {
    initializeFromStorage();
  }, [initializeFromStorage]);

  return null;
}
