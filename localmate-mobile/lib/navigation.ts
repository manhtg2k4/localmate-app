import { router } from 'expo-router';

/**
 * Go back one screen. When there is no previous screen (the page was opened directly, reloaded, or reached after
 * sign-in/out) `router.back()` throws "The action 'GO_BACK' was not handled by any navigator": go to `fallback` instead.
 */
export function goBack(fallback: string = '/'): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}
