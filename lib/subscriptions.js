const PLANS = [
  {
    id: 'starter',
    name: 'STARTER',
    price: 4.99,
    currency: 'USD',
    interval: 'month',
    audience: 'ליוצרים בתחילת הדרך',
    description: 'כלי המושן הראשונים שלך, יחד עם סביבת העריכה הבסיסית.',
    popular: false,
    plugins: ['motion-clips'],
    features: [
      { name: 'עורך וידאו בסיסי', status: 'available' },
      { name: 'Motion Clips', status: 'available' },
      { name: 'ניהול פרויקטים וייצוא MP4', status: 'available' }
    ]
  },
  {
    id: 'creator',
    name: 'CREATOR',
    price: 9.99,
    currency: 'USD',
    interval: 'month',
    audience: 'ליוצרי תוכן פעילים',
    description: 'עוד שליטה בעריכה עם מושן וכתוביות חכמות.',
    popular: true,
    plugins: ['motion-clips', 'subtitles-clips'],
    features: [
      { name: 'כל מה שכלול ב־STARTER', status: 'available' },
      { name: 'Motion Clips', status: 'available' },
      { name: 'כתוביות-קליפס: תמלול, Karaoke וייבוא SRT', status: 'available' },
      { name: 'כלי כתוביות מתקדמים', status: 'available' }
    ]
  },
  {
    id: 'pro',
    name: 'PRO',
    price: 14.99,
    currency: 'USD',
    interval: 'month',
    audience: 'לעורכים ולסטרימרים מתקדמים',
    description: 'כל כלי CREATOR וגישה לתוספים המתקדמים עם שחרורם.',
    popular: false,
    plugins: ['motion-clips', 'subtitles-clips'],
    features: [
      { name: 'כל מה שכלול ב־CREATOR', status: 'available' },
      { name: 'כל הפלאגינים הזמינים במסלולים הקודמים', status: 'available' },
      { name: 'CLIPS AI Highlights', status: 'soon' },
      { name: 'CLIPS COLLAB', status: 'soon' },
      { name: 'Streamer Pack ו־CLIPS LIVE', status: 'soon' },
      { name: 'גישה לתוספי PRO חדשים עם שחרורם', status: 'soon' }
    ]
  }
];

const PLUGIN_MIN_PLAN = {
  'motion-clips': 'starter',
  'subtitles-clips': 'creator'
};
const ORDER = ['starter', 'creator', 'pro'];

function getPlan(id) {
  return PLANS.find((p) => p.id === String(id || '').toLowerCase()) || null;
}

function listPlans() {
  return PLANS.map((p) => ({
    ...p,
    features: p.features.map((f) => ({ ...f })),
    plugins: [...p.plugins]
  }));
}

function requiredPlanForPlugin(pluginId) {
  return PLUGIN_MIN_PLAN[pluginId] || null;
}

function canAccessPlugin(planId, pluginId) {
  const plan = getPlan(planId);
  const required = requiredPlanForPlugin(pluginId);
  if (!plan || !required) return false;
  return ORDER.indexOf(plan.id) >= ORDER.indexOf(required) && plan.plugins.includes(pluginId);
}

module.exports = { listPlans, getPlan, canAccessPlugin, requiredPlanForPlugin };
