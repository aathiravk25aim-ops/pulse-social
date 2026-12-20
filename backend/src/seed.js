// Fills an empty database with friendly demo people and posts so the app looks alive on first run.
// Disable with SEED_DEMO=false. Demo login: demo@pulse.app / demo1234
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const Post = require('./models/Post');

const svg = (inner, a, b) =>
  'data:image/svg+xml;base64,' +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/>${inner}</svg>`
  ).toString('base64');

const SCENES = {
  sunset: svg('<circle cx="820" cy="380" r="150" fill="#ffe29a"/><path d="M0 800V560l240-170 220 150 260-220 260 190 220-120v410z" fill="#3a1f6e"/><path d="M0 800V650l300-110 300 90 330-120 270 100v190z" fill="#240f4d"/>', '#ff7a59', '#7b5cff'),
  ocean: svg('<circle cx="300" cy="230" r="90" fill="#fff6c9"/><path d="M0 520q150-60 300 0t300 0 300 0 300 0v280H0z" fill="#1fb5c9"/><path d="M0 600q150-60 300 0t300 0 300 0 300 0v200H0z" fill="#0b7fa8"/><path d="M0 690q150-50 300 0t300 0 300 0 300 0v110H0z" fill="#075a82"/><path d="M700 470l120-150 20 150z" fill="#fff"/><path d="M690 480h170l-30 40H715z" fill="#ff6b5b"/>', '#9be7ff', '#4aa8ff'),
  city: svg('<circle cx="930" cy="170" r="70" fill="#fff6c9"/><g fill="#101a3f"><rect x="60" y="420" width="130" height="380"/><rect x="210" y="300" width="110" height="500"/><rect x="340" y="480" width="150" height="320"/><rect x="510" y="250" width="120" height="550"/><rect x="650" y="400" width="140" height="400"/><rect x="810" y="330" width="110" height="470"/><rect x="940" y="460" width="190" height="340"/></g><g fill="#ffd166"><rect x="230" y="340" width="20" height="26"/><rect x="270" y="400" width="20" height="26"/><rect x="530" y="300" width="20" height="26"/><rect x="570" y="380" width="20" height="26"/><rect x="830" y="380" width="20" height="26"/><rect x="680" y="450" width="20" height="26"/></g>', '#2b2f77', '#ff8a65'),
  forest: svg('<circle cx="200" cy="170" r="80" fill="#fffbd1"/><g fill="#0f5f4a"><path d="M100 800l110-330 110 330z"/><path d="M330 800l140-420 140 420z"/><path d="M640 800l120-360 120 360z"/><path d="M900 800l130-390 130 390z"/></g><path d="M0 760q300-80 600 0t600 0v40H0z" fill="#073b30"/>', '#c8f7dc', '#5ed6a0'),
  aurora: svg('<path d="M0 360q300-220 600-40t600-120v200q-300 160-600 0T0 560z" fill="#2ee6c5" opacity=".55"/><path d="M0 460q300-180 600-20t600-100v160q-300 140-600 0T0 600z" fill="#a98bff" opacity=".6"/><g fill="#fff"><circle cx="150" cy="120" r="3"/><circle cx="420" cy="80" r="2"/><circle cx="700" cy="140" r="3"/><circle cx="980" cy="70" r="2"/><circle cx="1090" cy="190" r="3"/></g><path d="M0 800V690l200-70 230 60 260-90 240 70 270-50v190z" fill="#07122e"/>', '#0a1740', '#193a7a'),
};

const PEOPLE = ['demo', 'maya_k', 'arjun_dev', 'sofia_m', 'leo_waves', 'nina_codes'];
const BIOS = ['Just exploring Pulse 👋', 'Chasing sunsets 🌅', 'Building cool stuff 💻', 'Coffee, books & travel ☕', 'Surf, sun and sea 🏄', 'Debugging life one bug at a time 🐛'];

const POSTS = [
  [1, 'Golden hour from the hills today. Worth every step of the climb! 🌄 #sunset #hiking', 'sunset', [0, 2, 3, 4], [[2, 'Wow, that colour! 😍'], [3, 'Which trail is this?']]],
  [2, 'Shipped my first full-stack app today 🚀 React + Express + MongoDB feels great. #coding #buildinpublic', null, [0, 1, 3, 5], [[5, 'Congrats!! 🎉'], [1, 'Share the repo?'], [0, 'Love it, keep going 💪']]],
  [4, 'Morning surf check 🌊 glassy waves and zero crowd. #ocean #surf', 'ocean', [0, 1, 5], [[1, 'Take me with you next time 🏄']]],
  [3, 'City lights hit different after a long week. 🌃 #citylife #nightowl', 'city', [1, 2, 4], []],
  [5, 'Hot take: tabs vs spaces matters less than good naming. Fight me. 😄 #coding #devlife', null, [0, 2, 3, 4, 1], [[2, 'Naming things is the hardest problem 😂'], [4, 'Agreed 100%'], [3, 'spaces. always.']]],
  [1, 'Found a quiet forest trail and just breathed for a while. 🌲 #nature #mindful', 'forest', [2, 3, 5], [[3, 'Needed this today 🌿']]],
  [0, 'Welcome to Pulse! 👋 Try liking, commenting, saving a post and checking trending tags. Have fun! ✨ #welcome', null, [1, 2, 3, 4, 5], [[1, 'Loving the vibes ✨'], [4, 'This UI is so smooth!']]],
  [3, 'Northern lights were unreal last night 💚💜 #aurora #travel', 'aurora', [0, 1, 2, 4, 5], [[0, 'Bucket list!! ✈️'], [2, 'Absolutely stunning']]],
  [2, 'Coffee + lo-fi + a good bug to chase = perfect Sunday ☕ #coding #weekend', null, [5, 1], []],
  [4, 'Anyone else planning a beach trip this month? Suggestions welcome! 🏖️ #travel #ocean', null, [0, 3], [[3, 'Try Goa or Gokarna! 🌴']]],
];


const EXTRA = [
  [1, 'Sunday reset: laundry, playlists and a long walk. 🎧 #weekend #mindful'],
  [5, 'Reading about databases tonight. Indexes are basically magic. 📚 #coding #mongodb'],
  [2, 'Street food crawl was a win! 🌮 What should I try next? #foodie #travel'],
  [4, 'Paddleboarding at sunrise = zero stress. 🏄‍♂️ #ocean #sunrise'],
  [3, 'New desk setup is finally done. Cable management level: expert 😎 #devlife #setup'],
  [0, 'Tip: tap the 🔖 on a post to save it, and double-tap a photo to like it! ✨ #welcome'],
  [1, 'Rainy day, hot chai, good book. Perfect. ☔ #cozy #weekend'],
  [5, 'Just hit a 30-day streak of learning something new daily 🔥 #growth #buildinpublic'],
  [2, 'Finally finished my first 10k run! 🏃 Legs are jelly. #fitness #goals'],
  [4, 'The sky tonight is unreal. Look up! 🌌 #aurora #nightowl'],
  [3, 'Pair programming tip: explain it out loud. You will find the bug yourself. 🐛 #coding #devlife'],
  [1, 'Weekend baking: lemon cake attempt #3 🍋 #foodie #weekend'],
  [0, 'Say hi in the comments, then tap a name to see their profile! 👋 #welcome'],
  [5, 'Mountains are calling and my inbox can wait. ⛰️ #hiking #travel'],
  [2, 'Learning React hooks. useEffect finally clicked today 🎯 #coding #react'],
  [4, 'Beach cleanup this Saturday. Join in, it feels great! 🌍 #ocean #community'],
];

async function seedIfEmpty() {
  if (process.env.SEED_DEMO === 'false') return;
  if ((await Post.estimatedDocumentCount()) > 0 || (await User.estimatedDocumentCount()) > 0) return;
  console.log('[seed] Empty database - adding demo people and posts (set SEED_DEMO=false to skip)');

  const hash = await bcrypt.hash('demo1234', 8);
  const users = [];
  for (let i = 0; i < PEOPLE.length; i++) {
    users.push(await User.create({ username: PEOPLE[i], usernameLower: PEOPLE[i], email: i === 0 ? 'demo@pulse.app' : `${PEOPLE[i]}@pulse.app`, password: hash, bio: BIOS[i] }));
  }
  const now = Date.now();
  const ALL = [...POSTS.map((p) => p), ...EXTRA.map(([a, t], i) => [a, t, null, [(a + 1) % 6, (a + 2 + (i % 3)) % 6].filter((x, k, arr) => x !== a && arr.indexOf(x) === k), i % 3 === 0 ? [[(a + 3) % 6, 'Love this! 😊']] : []])];
  const ref = (u) => ({ user: u._id, username: u.username });

  for (let i = 0; i < ALL.length; i++) {
    const [author, text, scene, likers, comments] = ALL[i];
    const when = now - (ALL.length - i) * 97 * 60 * 1000; // spaced out, oldest first
    const doc = {
      _id: mongoose.Types.ObjectId.createFromTime(Math.floor(when / 1000)),
      ...ref(users[author]), text, image: scene ? SCENES[scene] : '',
      likes: likers.map((l, k) => ({ ...ref(users[l]), at: new Date(when + (k + 1) * 6 * 60000) })),
      comments: comments.map(([who, t], k) => ({ ...ref(users[who]), text: t, createdAt: new Date(when + (k + 1) * 11 * 60000) })),
      createdAt: new Date(when), updatedAt: new Date(when),
    };
    await Post.collection.insertOne({ ...doc, user: users[author]._id });
  }
}

module.exports = { seedIfEmpty };
