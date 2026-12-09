"use client";

import { useEffect, useState } from "react";
import type { Unsubscribe } from "firebase/firestore";

interface SubscriptionState<T> {
  data: T;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Subscribes to a Firestore listener for the lifetime of the component.
 * `subscribe` must be a stable function reference (define it outside the
 * component or memoise it).
 */
export function useSubscription<T>(
  subscribe: (onChange: (data: T) => void, onError: (error: Error) => void) => Unsubscribe,
  initialData: T,
): SubscriptionState<T> {
  const [state, setState] = useState<SubscriptionState<T>>({ data: initialData, isLoading: true, error: null });

  useEffect(() => {
    const unsubscribe = subscribe(
      (data) => setState({ data, isLoading: false, error: null }),
      (error) => {
        console.error("[firestore] Subscription failed", error);
        setState((previous) => ({ ...previous, isLoading: false, error }));
      },
    );
    return unsubscribe;
  }, [subscribe]);

  return state;
}
