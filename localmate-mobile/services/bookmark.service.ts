import api from './api';
import { ENDPOINTS } from '../constants/api';

export type BookmarkTarget = 'guide' | 'location';

export const bookmarkService = {
  /** Whether the signed-in user has saved this guide / location (stored on the server, per account). */
  async isBookmarked(targetType: BookmarkTarget, targetId: string): Promise<boolean> {
    const response = await api.get(ENDPOINTS.BOOKMARKS, { params: { targetType } });
    const items: Array<{ targetId: string }> = response.data.data || [];
    return items.some((b) => String(b.targetId) === String(targetId));
  },

  /** Adds or removes the bookmark. Resolves to the new state (true = saved). */
  async toggle(targetType: BookmarkTarget, targetId: string): Promise<boolean> {
    const response = await api.post(ENDPOINTS.BOOKMARKS_TOGGLE, { targetType, targetId });
    return Boolean(response.data.data?.bookmarked);
  },
};
