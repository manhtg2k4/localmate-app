const axios = require('axios');
const Location = require('../models/Location');

// Vietnamese / English cue words -> Location.category. Mirrors the n8n workflow's ranking.
const CATEGORY_CUES = {
  FOOD: /ẩm thực|món|ăn|quán|food|eat|cuisine/i,
  NATURE: /thiên nhiên|núi|biển|vịnh|hang|trekking|leo|nature|beach|mountain|hiking/i,
  CULTURE: /văn hóa|văn hoá|lịch sử|di tích|bảo tàng|phố cổ|culture|history|heritage|museum/i,
  RELIGIOUS: /chùa|đền|tâm linh|pagoda|temple|religious/i,
  SHOPPING: /mua sắm|chợ|shopping|market/i,
  ENTERTAINMENT: /giải trí|vui chơi|về đêm|entertainment|nightlife|show/i,
};
const CATEGORY_VI = {
  FOOD: 'ẩm thực', NATURE: 'thiên nhiên', CULTURE: 'văn hóa – lịch sử',
  RELIGIOUS: 'tâm linh', SHOPPING: 'mua sắm', ENTERTAINMENT: 'giải trí',
};

const rankByKeywords = (locations, preferences) => {
  const words = preferences.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2);
  return locations
    .map(l => {
      const haystack = [l.name, l.description, ...(l.tags || [])].join(' ').toLowerCase();
      const categoryHit = CATEGORY_CUES[l.category]?.test(preferences) ? 3 : 0;
      const wordHits = words.filter(w => haystack.includes(w)).length;
      return { l, score: categoryHit + wordHits + (l.ratingAvg || 0) / 10 };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ l }) => ({
      location_id: l._id,
      name: l.name,
      reason: `Địa điểm ${CATEGORY_VI[l.category] || 'nổi bật'} tại ${l.city}`
        + ((l.tags || []).length ? `, nổi bật với ${l.tags.slice(0, 3).join(', ')}.` : '.')
        + (l.ratingAvg ? ` Được du khách đánh giá ${l.ratingAvg.toFixed(1)}/5.` : ''),
      category: l.category,
      estimated_cost: l.priceRange,
      best_time: l.category === 'FOOD' ? 'Buổi tối' : 'Sáng sớm hoặc chiều muộn'
    }));
};

// The recommendation engine runs as an n8n workflow (n8n/recommend-workflow.json).
// The backend sends the tourist's preferences together with the active locations, so n8n can
// only pick places that really exist. If n8n is down, the same ranking runs locally.
const recommendWebhookUrl = () =>
  process.env.N8N_RECOMMEND_WEBHOOK_URL
  || (process.env.N8N_WEBHOOK_URL || 'http://localhost:5678/webhook/localmate-chat')
    .replace(/localmate-chat\/?$/, 'localmate-recommend');

const getRecommendations = async (preferences, city = null) => {
  const query = { isActive: true };
  if (city) query.city = new RegExp(require('../utils/helpers').escapeRegex(city), 'i');

  const locations = await Location.find(query)
    .limit(50)
    .select('name category priceRange city tags _id description ratingAvg')
    .lean();

  if (locations.length === 0) {
    return { recommendations: [], source: 'empty' };
  }

  try {
    const { data } = await axios.post(
      recommendWebhookUrl(),
      {
        preferences,
        city,
        locations: locations.map(l => ({
          id: String(l._id),
          name: l.name,
          category: l.category,
          price_range: l.priceRange,
          city: l.city,
          tags: l.tags || [],
          description: l.description || '',
          rating: l.ratingAvg || 0
        }))
      },
      { timeout: 8000 }
    );

    // Keep only places from the list we sent, whatever the workflow returns.
    const known = new Map(locations.map(l => [String(l._id), l]));
    const recommendations = (Array.isArray(data?.recommendations) ? data.recommendations : [])
      .filter(r => known.has(String(r.location_id)))
      .slice(0, 5)
      .map(r => {
        const l = known.get(String(r.location_id));
        return {
          location_id: l._id,
          name: l.name,
          reason: r.reason || '',
          category: l.category,
          estimated_cost: l.priceRange,
          best_time: r.best_time || ''
        };
      });
    if (recommendations.length === 0) throw new Error('n8n returned no usable recommendations');
    return { recommendations, source: 'n8n' };
  } catch (err) {
    console.error('n8n recommend workflow unavailable, using local ranking:', err.message);
    return { recommendations: rankByKeywords(locations, preferences).slice(0, 5), source: 'fallback' };
  }
};

module.exports = { getRecommendations, rankByKeywords };
