export type UpdateStatus = "New" | "Improved" | "Fixed" | "In progress" | "Coming soon";

export type UpdateFeature = {
  icon: string;
  title: string;
  tag?: UpdateStatus;
};

export type UpdateEntry = {
  id: string;
  title: string;
  date: string;
  status: UpdateStatus;
  summary: string;
  features: UpdateFeature[];
};

// Newest first
export const UPDATES: UpdateEntry[] = [
  {
    id: "new-student-welcome-offer-2026-08-12",
    title: "New Student Welcome Offer",
    date: "12 August 2026",
    status: "New",
    summary:
      "Brand-new Revizo accounts get 15% off their first Practice Paper and 10% off their first bundle for 7 days, applied automatically at checkout with a free subject Revision Checklist thrown in.",
    features: [
      { icon: "\u{1F381}", title: "15% off your first Practice Paper and 10% off your first bundle", tag: "New" },
      { icon: "\u23F3", title: "7-day window with a live countdown on your dashboard", tag: "New" },
      { icon: "\u2705", title: "Applied automatically at checkout — WELCOME15 works as a backup code", tag: "New" },
      { icon: "\u{1F4DD}", title: "Free subject Revision Checklist unlocked with your first order", tag: "New" },
      { icon: "\u{1F512}", title: "Eligibility and pricing decided server-side, so totals always match the charge", tag: "New" },
    ],
  },
  {

    id: "back-to-school-2026-countdown",
    title: "Back to School 2026 countdown",
    date: "11 August 2026",
    status: "New",
    summary:
      "The countdown area now includes a live Back to School 2026 timer alongside your exam and results countdowns, using Tuesday 1 September 2026 as the general UK reference date.",
    features: [
      { icon: "\u{1F392}", title: "New Back to School 2026 card counting down in days, hours, minutes and seconds", tag: "New" },
      { icon: "\u23F1\uFE0F", title: "Ticks in real time and never shows negative numbers", tag: "New" },
      { icon: "\u{1F4C5}", title: "Once 1 September 2026 passes the timer hides itself and the event stays listed", tag: "New" },
      { icon: "\u2139\uFE0F", title: "Clear note that exact return dates vary by school, college and sixth form", tag: "New" },
      { icon: "\u{1F4F1}", title: "Fully responsive on phones, tablets, laptops and desktops", tag: "New" },
    ],
  },
  {
    id: "dashboard-tutors-2026-07-29",
    title: "Dashboard rebuild, guest checkout and a proper tutors page",
    date: "29 July 2026",
    status: "Improved",
    summary:
      "A big day of changes. The dashboard has been rebuilt so the most useful thing is the first thing you see, you can buy a single Practice Paper without making an account, and the tutors page now actually shows you the channels and creators instead of just linking to them. We've also stopped pretending our support inbox is something it isn't.",
    features: [
      { icon: "🎯", title: "Dashboard leads with your predicted grade, with a line explaining where that number came from", tag: "Improved" },
      { icon: "🌱", title: "New first-time empty state that reveals the dashboard step by step instead of dumping everything at once", tag: "New" },
      { icon: "🃏", title: "Secondary cards toned down so they stop competing with the things that matter", tag: "Improved" },
      { icon: "🧭", title: "Clearer active states in the navigation so you can tell where you are", tag: "Improved" },
      { icon: "🗒️", title: "Stats now come with context, not just numbers floating on their own", tag: "Improved" },
      { icon: "🗑️", title: "Account deletion is easy to find in Settings instead of buried", tag: "Improved" },
      { icon: "📱", title: "Dashboard layout reflows properly on smaller phones", tag: "Fixed" },
      { icon: "🛒", title: "Guest checkout for individual Practice Papers, no account needed, email optional", tag: "New" },
      { icon: "🔢", title: "Guest buying is capped at 3 purchases before you'll need an account (bundles still need one)", tag: "New" },
      { icon: "✉️", title: "Support contact now says plainly that it's a temporary personal inbox while we're in beta", tag: "Improved" },
      { icon: "🎥", title: "Tutors page shows live avatars, banners, subscriber and video counts from YouTube", tag: "Improved" },
      { icon: "▶️", title: "Embedded video previews for featured YouTube tutors", tag: "New" },
      { icon: "🎵", title: "New \"Popular on TikTok\" section with independent UK revision creators", tag: "New" },
      { icon: "⚠️", title: "Clear note that the TikTok creators haven't been vetted the way the YouTube list was", tag: "New" },
      { icon: "🏛️", title: "History with Mr Atkinson added to the TikTok section for GCSE and A-Level history", tag: "New" },
      { icon: "📐", title: "TikTok previews now sit in a properly sized vertical player, so the like/comment/share controls aren't cropped and you don't have to scroll inside the card", tag: "Fixed" },
      { icon: "🤖", title: "Atlas knows about all of today's changes, so it can answer questions about the new dashboard, guest checkout and tutors page correctly", tag: "Improved" },
    ],
  },
  {

    id: "guest-checkout-2026-07-28",
    title: "Guest checkout, open browsing and mobile download fixes",
    date: "28 July 2026",
    status: "Improved",
    summary:
      "You no longer need an account to browse or buy a Practice Paper. Every paper page is open to everyone, checkout works with just an email address, and your download link is shown instantly on the confirmation screen as well as emailed to you. Downloads on phones have also been fixed.",
    features: [
      { icon: "🔓", title: "Practice Paper pages are fully browsable without signing in", tag: "Improved" },
      { icon: "🧭", title: "Fixed the broken sign-in redirect that could show a 404 after tapping \"View paper\"", tag: "Fixed" },
      { icon: "🛒", title: "Guest checkout, buy with just an email, account creation is optional", tag: "New" },
      { icon: "📧", title: "Paper and mark scheme download link emailed automatically after a guest purchase", tag: "New" },
      { icon: "📱", title: "Mobile downloads no longer spin forever, with a clear \"tap to retry\" state if something fails", tag: "Fixed" },
      { icon: "📊", title: "Homepage stats now show real, live numbers from the database instead of placeholders", tag: "Improved" },
    ],
  },
  {

    id: "results-countdown-2026-07-26",
    title: "Interactive Exam Results Countdown",
    date: "26 July 2026",
    status: "Improved",
    summary:
      "The results countdown in the header is now interactive. Hover it on desktop (or tap it on mobile) to see both A Level and GCSE Results Day, each with its full date and its own live countdown, with the event currently being counted down to clearly highlighted.",
    features: [
      { icon: "⏱️", title: "Hover popover showing A Level and GCSE Results Day side by side", tag: "New" },
      { icon: "📱", title: "Tap-to-expand card on mobile instead of hover", tag: "New" },
      { icon: "🎯", title: "\"Counting down\" badge highlights the next results day, and rolls over automatically once one passes", tag: "Improved" },
      { icon: "✨", title: "Smooth fade and lift animation, rounded brand-styled popover with soft shadows", tag: "Improved" },
      { icon: "🏬", title: "Homepage Practice Papers section redesigned as a premium split showcase with real paper covers", tag: "Improved" },
    ],
  },

  {
    id: "atlas-polish-2026-07-22",
    title: "Atlas everywhere, EduOwl retired",
    date: "22 July 2026",
    status: "Improved",
    summary:
      "The EduOwl mascot has been fully retired. Atlas is now the single assistant across the site, with a calmer visual identity, cleaner copy, and no more owl emoji or references anywhere in the product, emails, or changelog.",
    features: [
      { icon: "🧭", title: "Atlas icon replaces the EduOwl mascot in the homepage hero, feature showcase and empty states", tag: "Improved" },
      { icon: "🪶", title: "All 🦉 owl emoji and EduOwl copy removed from marketing, FAQ, changelog and transactional emails", tag: "Improved" },
      { icon: "🗣️", title: "Atlas system prompt and support prompts rewritten to speak as Atlas, not EduOwl", tag: "Improved" },
      { icon: "✨", title: "Consistent Atlas branding in FAQ, feature previews, and email templates", tag: "Improved" },
    ],
  },
  {
    id: "gcse-full-pack-2026-07-21",
    title: "GCSE Full Pack, Back to School storefront refresh",
    date: "21 July 2026",
    status: "New",
    summary:
      "The Revizo GCSE Full Pack is now our flagship bundle: all 8 GCSE Practice Papers and matching mark schemes for £19.99 in one purchase. The Bundles page has been simplified, the Practice Papers storefront now leads with a Back to School promotional banner, and the older per-subject bundles have been retired to keep the offer clean.",
    features: [
      { icon: "🎒", title: "Back to School promotional banner on the Practice Papers page", tag: "New" },
      { icon: "📦", title: "Revizo GCSE Full Pack (£19.99) as the flagship bundle with a premium new cover", tag: "New" },
      { icon: "🧹", title: "Retired the standalone GCSE Maths, Science and English bundles across the site", tag: "Improved" },
      { icon: "🔒", title: "\"Other Bundles Coming Soon\" placeholders for upcoming A-Level and toolkit packs", tag: "Coming soon" },
      { icon: "🛒", title: "Full Pack checkout unlocks all 8 subjects and mark schemes instantly on your account", tag: "Improved" },
    ],
  },
  {
    id: "practice-papers-2026-07-19",
    title: "Revizo Practice Papers, unified across every subject",
    date: "19 July 2026",
    status: "New",
    summary:
      "Predicted Papers are now Revizo Practice Papers. Every subject (Maths, English Language, Physics, Chemistry, Biology, Geography, Computer Science and History) uses the same premium generation system: official Revizo cover on page 1, the paper starts on page 2, subject-appropriate question mix, and a matching mark scheme.",
    features: [
      { icon: "📘", title: "Standardised 25-question / 80-mark structure for Maths and the sciences", tag: "New" },
      { icon: "🖋️", title: "Realistic source, essay and level-based tasks for English Language and History", tag: "New" },
      { icon: "🖼️", title: "Official Revizo subject cover forced as page 1 across every subject", tag: "Improved" },
      { icon: "🧮", title: "Generous workspace boxes scaled to the mark value of each question", tag: "Improved" },
      { icon: "🧾", title: "Mark scheme numbering mirrors the paper exactly, with level grids on essays", tag: "Improved" },
      { icon: "🛒", title: "Checkout, receipts and dashboard copy now read 'Revizo Practice Papers'", tag: "Improved" },
    ],
  },

  {
    id: "widget-consistency-2026-07-14",
    title: "Floating Widget Consistency",
    date: "14 July 2026",
    status: "Improved",
    summary:
      "Atlas and Revizo Support now look like a single, grouped set of actions. Both buttons share the same size, padding, radius, and glassmorphism styling, and they sit neatly on the same vertical axis.",
    features: [
      { icon: "📐", title: "Identical width, height, padding, and border radius for both buttons", tag: "Improved" },
      { icon: "🪟", title: "Matching glassmorphism shadow, gradient, and hover animation", tag: "Improved" },
      { icon: "📏", title: "Tighter 12px vertical gap so they feel grouped, not scattered", tag: "Improved" },
      { icon: "🎯", title: "Aligned on the same right edge across desktop and mobile", tag: "Improved" },
      { icon: "🧭", title: "Atlas chat panel clears the stacked buttons on every screen", tag: "Fixed" },
    ],
  },
  {
    id: "eduowl-voice-2026-07-13",
    title: "Atlas Voice & Expressive Animation",
    date: "13 July 2026",
    status: "New",
    summary:
      "Atlas can now speak replies aloud with a warm British tutor voice, and the mascot comes to life with lip-synced beak movement, blinking, breathing, and emotion-driven expressions.",
    features: [
      { icon: "🔊", title: "ElevenLabs Text-to-Speech through a secure backend proxy", tag: "New" },
      { icon: "🎙️", title: "Warm, calm British tutor voice with adjustable speed", tag: "New" },
      { icon: "🔘", title: "Listen button on every Atlas reply with stop and retry", tag: "New" },
      { icon: "🗣️", title: "Beak movement synced to real audio amplitude", tag: "New" },
      { icon: "😊", title: "Emotion states: happy, thinking, encouraging, curious, celebrating", tag: "New" },
      { icon: "💾", title: "LRU cache for repeated phrases to reduce API usage", tag: "Improved" },
      { icon: "♿", title: "Respects reduced-motion preference and has separate voice/animation toggles", tag: "Improved" },
    ],
  },
  {
    id: "eduowl-streaming-2026-07-11",
    title: "Atlas Real-Time Streaming",
    date: "11 July 2026",
    status: "New",
    summary:
      "Atlas now streams replies as they're generated, you can start reading straight away, just like modern AI chats.",
    features: [
      { icon: "⚡", title: "Live word-by-word streaming responses", tag: "New" },
      { icon: "💭", title: "\"Atlas is thinking…\" indicator before the first words", tag: "Improved" },
      { icon: "📝", title: "Markdown formatting (headings, lists, bold, code) preserved while streaming", tag: "New" },
      { icon: "🚀", title: "Removed artificial typing delay, replies feel instant", tag: "Improved" },
      { icon: "🔌", title: "Graceful handling of network interruptions (no duplicated text)", tag: "Fixed" },
      { icon: "📜", title: "Smooth auto-scroll as new text arrives", tag: "Improved" },
    ],
  },
  {
    id: "polish-2026-07-05",
    title: "Dashboard, Bundles & Mascot Polish",
    date: "5 July 2026",
    status: "Improved",
    summary:
      "A tidy-up pass across the site: a calmer Atlas mascot, a cleaner dashboard, dark-only theme, smarter exam countdowns and a friendlier bundle experience.",
    features: [
      { icon: "🧭", title: "Atlas now sits still (calm blinking only)", tag: "Improved" },
      { icon: "🌙", title: "Removed the light theme, Revizo is now dark-only", tag: "Improved" },
      { icon: "📦", title: "Bundle cards simplified, no more duplicate View Details button", tag: "Improved" },
      { icon: "⏱️", title: "Past exams no longer appear in Upcoming Exams", tag: "Fixed" },
      { icon: "🎉", title: "Dashboard now shows the next Results Day countdown", tag: "New" },
      { icon: "🧭", title: "Start Revising sends signed-in users straight to their dashboard", tag: "Improved" },
      { icon: "📝", title: "Refreshed changelog page", tag: "Improved" },
      { icon: "📱", title: "Mobile spacing tightened across the dashboard", tag: "Improved" },
    ],
  },

  {
    id: "coming-next",
    title: "Coming Next",
    date: "Coming soon",
    status: "Coming soon",
    summary:
      "Revizo is still being improved with more revision tools, better tracking, and stronger support for UK students.",
    features: [
      { icon: "✨", title: "More practice papers", tag: "Coming soon" },
      { icon: "🏫", title: "More subjects and exam boards", tag: "Coming soon" },
      { icon: "📊", title: "Better revision analytics", tag: "Coming soon" },
      { icon: "🔔", title: "Smarter reminders", tag: "Coming soon" },
      { icon: "♿", title: "More accessibility tools", tag: "Coming soon" },
      { icon: "🇬🇧", title: "More UK language support", tag: "Coming soon" },
      { icon: "🧭", title: "Better Atlas explanations", tag: "In progress" },
      { icon: "📱", title: "Improved mobile experience", tag: "In progress" },
      { icon: "🎛️", title: "More dashboard personalisation", tag: "Coming soon" },
    ],
  },
  {
    id: "homepage-2026-06-22",
    title: "Revizo Homepage & Study Experience Upgrade",
    date: "22 June 2026",
    status: "New",
    summary:
      "Revizo's homepage and study experience were upgraded to feel cleaner, more premium, and more useful for students.",
    features: [
      { icon: "🎨", title: "Homepage redesign", tag: "New" },
      { icon: "🧩", title: "Cleaner feature sections", tag: "Improved" },
      { icon: "📱", title: "App preview / mockups", tag: "New" },
      { icon: "🧭", title: "Atlas improvements", tag: "Improved" },
      { icon: "💬", title: "Revizo Support improvements", tag: "Improved" },
      { icon: "🎓", title: "Qualification card layout", tag: "Improved" },
      { icon: "✨", title: "Cursor glow interaction", tag: "New" },
      { icon: "⌨️", title: "Human-style animated headline", tag: "New" },
      { icon: "🌓", title: "Light, dark and system theme", tag: "Improved" },
      { icon: "🔥", title: "Revision streaks up to 365 days", tag: "New" },
      { icon: "🏆", title: "Rank system", tag: "New" },
      { icon: "🧭", title: "Dashboard improvements", tag: "Improved" },
      { icon: "📲", title: "Mobile layout improvements", tag: "Improved" },
    ],
  },
  {
    id: "homepage-pre-2026-06-22",
    title: "Homepage & Study Tools",
    date: "Before 22 June 2026",
    status: "Improved",
    summary:
      "Revizo already had core study tools before the latest homepage upgrade, including qualification selection, results countdowns, exam board support, past papers, practice papers, and revision tools.",
    features: [
      { icon: "🎓", title: "Qualification cards" },
      { icon: "🎉", title: "Results day countdown" },
      { icon: "🎠", title: "Exam board carousel" },
      { icon: "📄", title: "Past paper browsing" },
      { icon: "✨", title: "Practice paper cards" },
      { icon: "🧰", title: "Revision tools" },
      { icon: "⚖️", title: "Exam board disclaimer" },
      { icon: "🧑‍🎓", title: "Student-focused homepage sections" },
    ],
  },
  {
    id: "nav-support-2026-06-13",
    title: "Navigation, Support & Settings",
    date: "13, 14 June 2026",
    status: "Improved",
    summary:
      "Revizo's navigation, support experience, and settings were improved to make the platform easier to use.",
    features: [
      { icon: "🧭", title: "Cleaner signed-out navigation", tag: "Improved" },
      { icon: "📂", title: "Premium dropdown menu", tag: "In progress" },
      { icon: "💬", title: "Revizo Support improvements", tag: "Improved" },
      { icon: "🧭", title: "Atlas support improvements", tag: "Improved" },
      { icon: "🌓", title: "Theme options: light, dark, system", tag: "New" },
      { icon: "🌐", title: "Language support", tag: "Coming soon" },
      { icon: "📝", title: "Account deletion reason screen", tag: "New" },
      { icon: "🔊", title: "Narrator / read-aloud accessibility", tag: "Coming soon" },
    ],
  },
  {
    id: "email-2026-06-10",
    title: "Email & Account Communication",
    date: "10 June 2026",
    status: "Improved",
    summary:
      "Revizo's email and account communication system was planned and improved so students can receive clearer updates and account messages.",
    features: [
      { icon: "✉️", title: "Branded emails from noreply@examrevizo.online" },
      { icon: "👋", title: "Welcome emails" },
      { icon: "📰", title: "Weekly practice paper promo emails" },
      { icon: "🔥", title: "Streak reminder emails" },
      { icon: "⏰", title: "Exam reminder emails" },
      { icon: "🗑️", title: "Account deletion confirmation emails" },
      { icon: "🎛️", title: "Email preference toggle" },
      { icon: "🚫", title: "Unsubscribe / suppression support" },
    ],
  },
  {
    id: "purchase-2026-05-30",
    title: "Purchase & Practice Paper Flow",
    date: "30 May 2026",
    status: "Improved",
    summary:
      "Work started on making practice papers easier to buy, unlock, and access securely from a student account.",
    features: [
      { icon: "💳", title: "Stripe checkout improvements" },
      { icon: "🧾", title: "Purchase history", tag: "In progress" },
      { icon: "✅", title: "Thank-you / unlock page" },
      { icon: "📁", title: "Dashboard purchased papers" },
      { icon: "🔐", title: "Secure PDF download flow" },
      { icon: "📧", title: "Branded purchase email", tag: "In progress" },
      { icon: "🛡️", title: "Duplicate purchase prevention" },
    ],
  },
  {
    id: "foundation-2026-05-20",
    title: "Revizo Foundation",
    date: "20 May 2026",
    status: "New",
    summary:
      "Revizo started as a UK revision and exam platform built around exam countdowns, past papers, practice papers, premium resources, dashboards, and protected student tools.",
    features: [
      { icon: "🇬🇧", title: "UK revision platform foundation" },
      { icon: "⏳", title: "Exam countdowns" },
      { icon: "📄", title: "Past paper structure" },
      { icon: "✨", title: "Practice paper idea" },
      { icon: "🧭", title: "Dashboard planning" },
      { icon: "💎", title: "Premium feature planning" },
      { icon: "🔒", title: "Protected content planning" },
    ],
  },
];

export const LATEST_UPDATE_ID = UPDATES.find((u) => u.status !== "Coming soon" && u.status !== "In progress")?.id ?? UPDATES[0].id;
