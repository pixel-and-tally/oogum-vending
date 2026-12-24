/*
 * THE CONTENT FILE. Business facts and copy for Oogum Vending.
 *
 * The owners can change phone, email, social links, call hours, bios and
 * locations themselves in the hub (Settings). Their saved values win over the
 * ones here (src/lib/settings.ts); the values here are the starting point.
 * They can also reword most text in the hub (Edit website, src/copy.ts). Those
 * edits are saved under each item's `id`, so never change or reuse an id.
 *
 * Rules: no em dashes, no invented reviews, stats or locations. Leave a field
 * empty ("") rather than guess; the pages hide anything that is empty.
 * Fields marked TODO are waiting on Stephen and Nancy.
 */
import type { Availability } from "./lib/schedule";

export const site = {
  name: "Oogum Vending",
  owners: "Stephen and Nancy Turner",
  // From the owners' flier.
  tagline: "Convenience, Reimagined.",
  url: "https://oogumvending.com",
  description:
    "Family-owned Oogum Vending places refrigerated smart AI vending machines in Charlotte, NC and surrounding areas. Tap, grab and go. We stock, monitor and maintain everything, at no cost to the host.",
  hometown: "Belmont, NC",
  // From the flier. Used for local search.
  county: "Gaston County",
  // Big headline for search results and link previews.
  seoTitle: "Smart AI Vending in Belmont, Gastonia and Charlotte, NC",
  serviceArea: "Charlotte, NC and surrounding areas",
  // Towns Blake listed (2026-11-20). Shown on the home and About pages.
  towns: ["Charlotte", "Gastonia", "Belmont", "Mount Holly", "Cramerton"],

  // Contact, from the owners' flier. Empty values are hidden on the site.
  email: "Connect@OogumVending.com",
  phone: "704-559-9650",
  // Social pages, full links. Empty ones are hidden. The owners can set these in the hub (Settings).
  social: { facebook: "" as string, instagram: "" as string, tiktok: "" as string },
  // Machine platform, e.g. "Nayax" or the cooler maker. Shown on the hub only.
  machinePlatform: "",
  // Path under public/. Their current logo; swap the file if they pick a new one. Empty shows a text sign.
  logo: "/oogum-logo.png",
  // The main button on every page (the owners' wording, 2026-11-21).
  cta: "Bring vending to my location",
} as const;

/**
 * About Us. Stephen and Nancy liked a "meet the family" page that says it is a
 * family-owned business that delivers personalized attention. Everything here
 * is a promise about how they work, not a made-up story.
 */
export const family = {
  promise: "A family-owned business that delivers personalized attention.",
  // TODO: a line about each owner in their own words. Empty bios are hidden.
  owners: [
    { name: "Stephen", bio: "" },
    { name: "Nancy", bio: "" },
  ],
  // What "personalized attention" means in practice. Facts from the flier and the owners.
  attention: [
    { id: "one-of-us", title: "You get one of us", body: "Call or text and Stephen or Nancy picks up. No call center, no ticket number." },
    { id: "menu", title: "A menu picked for your spot", body: "We choose the drinks and snacks for the people who walk past your machine, and change them when tastes change." },
    { id: "stock", title: "We see it before you do", body: "The machine tracks its own stock and alerts us when it runs low, so we restock before it's empty." },
    { id: "fix", title: "We fix it ourselves", body: "Cleaning, repairs and restocking are on us. You don't lift a finger or pay a cent." },
  ],
};

/** Short promises from the flier, shown on the navy strip. */
export const promises = ["Improve satisfaction", "Hassle-free service", "No cost to you"];

/** Where machines are today. Real locations only. */
export const locations: { name: string; city: string; note?: string }[] = [
  { name: "Firestone", city: "Belmont, NC" },
];

/** The flier's "Why choose Oogum Vending?" points: the five cornerstones on the home page. */
export type Cornerstone = {
  id: string;
  title: string;
  body: string;
  icon: "tap" | "basket" | "wrench" | "support" | "free";
  tone: "orange" | "lime" | "sky" | "sun" | "ink";
};

export const cornerstones: Cornerstone[] = [
  { id: "machines", title: "Modern machines", body: "Refrigerated smart AI machines with cashless payment. Just tap, grab and go.", icon: "tap", tone: "sky" },
  { id: "products", title: "Quality products", body: "Popular snacks, beverages and healthier options, customized to your needs.", icon: "basket", tone: "lime" },
  { id: "service", title: "Full service", body: "We stock, monitor and maintain everything, so you don't have to.", icon: "wrench", tone: "sun" },
  { id: "support", title: "Reliable support", body: "Local, family service you can count on. Proudly serving Charlotte and the surrounding area.", icon: "support", tone: "ink" },
  { id: "free", title: "100% free service", body: "Absolutely no cost to you. We bring the machine; you give it a plug and a spot.", icon: "free", tone: "orange" },
];

/** What happens after a business asks for a machine. Shown on the host page. */
export const hostSteps = [
  { id: "tell", title: "Tell us about your spot", body: "Send the form or call. It takes two minutes and there's no commitment." },
  { id: "visit", title: "We come see it", body: "Stephen or Nancy visits, looks at the space and the outlet, and talks through what your customers like." },
  { id: "bring", title: "We bring the machine", body: "We set it up, stock it and look after it from then on. If your spot isn't a good fit, we'll tell you straight." },
];

/**
 * Questions hosts ask. Answers use only facts from the owners and their flier.
 * TODO (Stephen and Nancy): add contract length, commission or revenue share,
 * and how soon a machine can go in, once they decide. Don't guess these.
 */
export const faqs: { id: string; q: string; a: string }[] = [
  {
    id: "free",
    q: "Is it really free?",
    a: "Yes. We bring the machine, own it, stock it, clean it and fix it. You don't buy, lease or pay anything. You give it a standard outlet and a spot people walk past.",
  },
  {
    id: "room",
    q: "How much room does it need?",
    a: "About the floor space of a home refrigerator, near a standard outlet. We'll look at the spot with you before anything moves in.",
  },
  {
    id: "pay",
    q: "How do customers pay?",
    a: "They tap or swipe a card or phone, the door unlocks, they grab what they want and checkout happens on its own when they close the door. It's cashless, so your staff never handles money.",
  },
  {
    id: "menu",
    q: "What goes in it?",
    a: "Cold drinks, popular snacks and healthier picks, chosen for the people at your spot. Tell us what your customers ask for and we'll stock it.",
  },
  {
    id: "stock",
    q: "Who keeps it full?",
    a: "We do. The machine keeps track of its own stock and alerts us when something runs low, so we restock before it's empty.",
  },
  {
    id: "problems",
    q: "What if something goes wrong?",
    a: "Call or text us. You'll get Stephen or Nancy, not a call center, and we'll take care of it.",
  },
  {
    id: "places",
    q: "What kind of places is it good for?",
    a: "Anywhere people wait or work: shop waiting rooms, offices, break rooms, gyms and lobbies. Our first machine is in the waiting room at Firestone in Belmont.",
  },
  {
    id: "area",
    q: "Where do you serve?",
    a: "Charlotte and the towns around it, including Gastonia, Belmont, Mount Holly and Cramerton. We live in Belmont, so Gaston County is right down the road for us.",
  },
];

/** How a customer buys, shown as three steps. */
export const steps = [
  { id: "tap", title: "Tap", body: "Swipe or tap a card or phone on the reader." },
  { id: "grab", title: "Grab", body: "The door unlocks. Take what you want." },
  { id: "go", title: "Go", body: "Close the door and checkout happens on its own." },
];

// When a host can request a call with the owners (Eastern). TODO: their real hours.
export const availability: Availability = {
  timeZone: "America/New_York",
  callMinutes: 20,
  stepMinutes: 30,
  noticeHours: 18,
  daysAhead: 14,
  weekly: {
    1: [["09:00", "17:00"]],
    2: [["09:00", "17:00"]],
    3: [["09:00", "17:00"]],
    4: [["09:00", "17:00"]],
    5: [["09:00", "17:00"]],
  },
};

/** Stores the price tracker compares. Add or remove freely. */
export const stores = ["Costco", "Sam's Club", "Walmart", "Target", "Amazon", "Other"] as const;
export type Store = (typeof stores)[number];

/**
 * Automatic online prices on the hub's Prices page (src/lib/online-prices.ts).
 * Off until the SERPAPI_KEY secret is set in Cloudflare. SerpApi's free plan
 * covers about 100 searches a month: one search per watched item per refresh,
 * so 20 items weekly fits with room for a few Refresh clicks.
 */
export const priceLookup = {
  /** Most items the owners can watch. */
  maxItems: 20,
  /** Where the searches come from, so Google shows local store prices. */
  location: "Belmont, North Carolina, United States",
  /** Stores whose online prices count. Anything else Google lists is skipped. */
  stores: ["Walmart", "Target", "Sam's Club", "Costco", "Amazon"] as Store[],
  /** Least time between Refresh clicks, so a double tap doesn't spend searches. */
  minMinutesBetween: 60,
};

/** The shopping trip plan on the hub's Prices page (shoppingTrip in src/lib/prices.ts). */
export const shoppingTrip = {
  /**
   * Skip a store when buying its items at stores already on the trip costs at
   * most this much more in total (one pack of each). Above it, the stop is worth it.
   */
  maxExtraPerStop: 5,
};

/** Stages a host request moves through in the hub. */
export const requestStages = ["New", "Called", "Visited", "Signed", "Not a fit"] as const;
export type RequestStage = (typeof requestStages)[number];
