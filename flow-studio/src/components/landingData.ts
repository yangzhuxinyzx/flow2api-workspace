// Google Flow landing page 完整媒体资源 URL
// 通过 server.mjs /gstatic/ 代理（VPS 在德国能访问 Google，前端不直连）
const GSTATIC = '/gstatic';
const LABS = '/gstatic'; // labs.google/fx 资源也走同代理（如需）

export const MEDIA = {
  // Hero
  heroVideo: `${GSTATIC}/landing_hero__background_video__420w.mp4`,
  heroPoster: `${GSTATIC}/landing_video__poster-desktop.png`,
  // Models
  omniVideo: `${GSTATIC}/landing_models__card_video__omni.mp4`,
  veoVideo: `${GSTATIC}/landing_models__card_video__veo.mp4`,
  nanoImg: `${GSTATIC}/landing_models__card_image__nano.png`,
  // Logo & icons
  flowWordmark: `${LABS}/pinhole/hero/wordmark.svg`,
  xLogo: `${LABS}/icons/x-logo.svg`,
  igLogo: `${LABS}/icons/instagram-logo.svg`,
  dcLogo: `${LABS}/icons/discord-logo-white.svg`,
};

export interface ToolEntry {
  name: string;
  author: string;
  authorImg: number;
  media: number;
  desc: string;
}

export const TOOLS: ToolEntry[] = [
  { name: 'Type Overlays', author: 'Google', authorImg: 0, media: 0, desc: 'Add animated text to your videos' },
  { name: 'Video Resizer', author: 'Google', authorImg: 0, media: 1, desc: 'Resize your videos into any aspect ratio' },
  { name: 'Image Editor', author: 'Google', authorImg: 1, media: 2, desc: 'Transform objects, add text, and adjust image sizing' },
  { name: 'Storyboard Studio', author: 'Google', authorImg: 2, media: 3, desc: 'Write a script, create the cast, and visualize a storyboard' },
  { name: 'Shader Effects', author: 'Google', authorImg: 3, media: 4, desc: 'Apply customizable visual filters to your videos and images' },
  { name: 'Mockup', author: 'Google', authorImg: 4, media: 5, desc: 'Comp your image into different environments' },
  { name: 'Ribbit', author: 'Google', authorImg: 5, media: 6, desc: 'Perform videos live as the beat drives playback' },
  { name: 'Converge', author: 'Kat Zhang', authorImg: 6, media: 7, desc: 'Render your sketches' },
  { name: 'Character X-ray', author: 'Chris Maestas', authorImg: 7, media: 8, desc: 'Develop your characters and their backstory' },
  { name: 'pixelBento', author: 'MetaPuppet', authorImg: 8, media: 9, desc: 'Apply post-processing effects like lo-fi and glitch' },
  { name: 'Grid Architect', author: 'László Gaal', authorImg: 11, media: 10, desc: 'Create image grids and extract individual images' },
  { name: 'Scout360', author: 'Henry Daubrez', authorImg: 9, media: 11, desc: 'Capture a 360 degree environment from an image' },
];

export interface SessionEntry {
  title: string;
  desc: string;
  creator: string;
  role: string;
  video: string;
  poster: string;
}

export const SESSIONS: SessionEntry[] = [
  {
    title: 'Until We Meet Again',
    desc: "Deep in a forgotten forest lives an unassuming friendship between a stone golem and a dandelion who breaks through the soil every spring.",
    creator: 'Julie Wieland', role: 'Art Director and Visual Artist',
    video: `${GSTATIC}/landing_sessions__video_mp4__until_we_meet_again_preview.mp4`,
    poster: `${GSTATIC}/landing_sessions__video_poster__until_we_meet_again.webp`,
  },
  {
    title: 'A Small Gap in Time',
    desc: 'A personal short film about a brief moment between sleep and waking.',
    creator: 'Calvin Herbst', role: 'Director',
    video: `${GSTATIC}/landing_sessions__video_mp4__a_small_gap_in_time_preview.mp4`,
    poster: `${GSTATIC}/landing_sessions__video_poster__a_small_gap_in_time.webp`,
  },
  {
    title: 'My Body Knows Things',
    desc: 'At the intersection of fashion and experimental film, the project explores what the body expresses through clothing, gesture, and posture.',
    creator: 'COMBO & Charline Prat', role: 'Creative Studio / Fashion Designer',
    video: `${GSTATIC}/landing_sessions__video_mp4__my_body_knows_things_preview.mp4`,
    poster: `${GSTATIC}/landing_sessions__video_poster__my_body_knows_things.webp`,
  },
  {
    title: 'Ocean View',
    desc: 'A woman dreams of seeing the ocean.',
    creator: 'Léo Cannone', role: 'Filmmaker',
    video: `${GSTATIC}/landing_sessions__video_mp4__ocean_view_master.mp4`,
    poster: `${GSTATIC}/landing_sessions__video_poster__ocean_master.webp`,
  },
  {
    title: 'The Sun Returned',
    desc: 'A meditation of family bonds and its parallels to the natural world.',
    creator: 'Katie Luo', role: 'Artist',
    video: `${GSTATIC}/landing_sessions__video_mp4__the_sun_returned_preview.mp4`,
    poster: `${GSTATIC}/landing_sessions__video_poster__the_sun_returned.webp`,
  },
  {
    title: 'Lucky Boy',
    desc: "A man obsessed with lottery scratchers dreams of escaping his dead-end life.",
    creator: 'OLD NEW RARE', role: 'Creative Studio',
    video: `${GSTATIC}/landing_sessions__video_mp4__lucky_boy_preview.mp4`,
    poster: `${GSTATIC}/landing_sessions__video_poster__lucky_boy.webp`,
  },
];

export const CAPABILITIES = [
  { tag: 'Plan', title: 'Meet your agent', desc: "Your agent in Google Flow is an intelligent, creative partner. It's built with Gemini's intelligence and a deep understanding of your project to help unlock some of your best work while you stay in the flow." },
  { tag: 'Create', title: 'Create without bounds', desc: "Turn your inspiration into reality. Whether you're blending text, image, and video inputs with Gemini Omni or building custom tools, Google Flow gives you an adaptable canvas to build with your imagination." },
  { tag: 'Refine', title: 'Refine with confidence', desc: 'Use natural language to perform complex, iterative edits, tweak individual assets with professional controls, and easily scale those changes across your entire project.' },
];

export const PRICING = [
  { name: 'Free', credits: '50 daily credits', price: '$0', note: 'with a Google Account', features: ['Gemini Omni Flash', 'Nano Banana Pro', 'Veo 3.1', 'Text to Video', 'Frames to Video', 'Agent'] },
  { name: 'Google AI Plus', credits: '200 monthly credits', price: 'Included', note: '', features: ['Everything in Free', 'Tool Creation', '1080p upscaling', 'Video-to-video editing', 'Higher image limits'] },
  { name: 'Google AI Pro', credits: '1,000 monthly credits', price: 'Included', note: 'Most popular', features: ['Everything in Plus', 'AI credits (top-ups)', 'Gemini 3.1 Pro', 'YouTube Premium Lite', '5 TB storage'] },
  { name: 'Google AI Ultra', credits: '10,000 monthly credits', price: '$99.99', note: '', features: ['Everything in Pro', '4K upscaling', 'Highest image limits', 'Gemini 3.1 Pro Deep Think', 'YouTube Premium', '20 TB storage'] },
  { name: 'Google AI Ultra Max', credits: '25,000 monthly credits', price: '$199.99', note: '', features: ['Everything in Ultra', '30 TB storage', 'Highest agent access'] },
];

export const FAQ_ITEMS = [
  { q: 'Who is Google Flow for?', a: "Google Flow is for anyone looking to explore visual ideas and turn those ideas into reality. From films, to music videos, to concepting new forms of art, we've seen a wide range of creators and artists use Flow for their creative work." },
  { q: 'How much does it cost to generate images and videos?', a: 'Costs vary across image, video and model selection. Nano Banana Pro costs 0 credits per image, while Veo 3.1 ranges from 5 to 100 credits depending on quality tier.' },
  { q: 'Where is Google Flow available?', a: 'Google Flow is available in most countries. See the full list of country availability in Settings.' },
  { q: 'Can I use generated content commercially?', a: 'Yes. Content you create with Google Flow is yours to use commercially, subject to Google\'s Generative AI terms. You retain ownership of your prompts and outputs.' },
  { q: 'How long does generation take?', a: 'Image generation typically completes in 10-20 seconds. Video generation ranges from 1-3 minutes depending on model, duration, and quality tier. Fast mode produces results in under 60 seconds.' },
  { q: 'What languages does the agent support?', a: 'The AI agent understands and responds in over 40 languages, including English, Chinese, Japanese, Korean, Spanish, French, German, Arabic, and more. Generation prompts work best in English.' },
  { q: 'Can I edit existing videos or images?', a: 'Absolutely. Use Ingredients mode to blend references, Frames mode for first/last frame interpolation, or the Image Editor tool for layer-based edits with text and masks.' },
  { q: 'Is there an API or integration?', a: 'Google Flow offers a REST API on Ultra plans for programmatic access. Webhooks, batch generation, and SDK support for Python and Node.js are included.' },
];

// 社交图标 SVG path
export const SOCIAL_ICONS = {
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  instagram: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0 5.838a6 6 0 100 12 6 6 0 000-12zm0 9.163a3.163 3.163 0 110-6.326 3.163 3.163 0 010 6.326zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z',
  discord: 'M20.317 4.37a19.79 19.79 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028 14.09 14.09 0 001.226-1.994.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z',
};

export const NAV_ITEMS = [
  { label: 'Overview', id: 'hero' },
  { label: 'Models', id: 'models' },
  { label: 'Capabilities', id: 'capabilities' },
  { label: 'Tools', id: 'tools' },
  { label: 'Flow Sessions', id: 'sessions' },
  { label: 'Pricing', id: 'pricing' },
];
