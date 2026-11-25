import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion as useReanimatedReducedMotion } from 'react-native-reanimated';

/**
 * Respects system Reduce Motion accessibility setting across platforms.
 * Disables entry/stagger translation when active and keeps only short fades.
 */
export function useReduceMotion(): boolean {
  const reanimatedReduced = useReanimatedReducedMotion();
  const [systemReduced, setSystemReduced] = useState<boolean>(Boolean(reanimatedReduced));

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setSystemReduced(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted) setSystemReduced(enabled);
      },
    );

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return systemReduced || Boolean(reanimatedReduced);
}
