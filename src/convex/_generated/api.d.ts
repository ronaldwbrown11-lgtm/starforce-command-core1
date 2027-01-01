/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as achievements from "../achievements.js";
import type * as admin from "../admin.js";
import type * as aiAssistant from "../aiAssistant.js";
import type * as aiAssistantHelpers from "../aiAssistantHelpers.js";
import type * as aiCost from "../aiCost.js";
import type * as aiSpend from "../aiSpend.js";
import type * as arg from "../arg.js";
import type * as assets from "../assets.js";
import type * as atlas3d from "../atlas3d.js";
import type * as atlasSeed from "../atlasSeed.js";
import type * as auth from "../auth.js";
import type * as auth_emailOtp from "../auth/emailOtp.js";
import type * as auth_otpRateLimit from "../auth/otpRateLimit.js";
import type * as blog from "../blog.js";
import type * as canonFiles from "../canonFiles.js";
import type * as canonScanner from "../canonScanner.js";
import type * as canonScannerHelpers from "../canonScannerHelpers.js";
import type * as captainLog from "../captainLog.js";
import type * as changelog from "../changelog.js";
import type * as content from "../content.js";
import type * as contests from "../contests.js";
import type * as creatorHub from "../creatorHub.js";
import type * as cronJobs from "../cronJobs.js";
import type * as diagnostics from "../diagnostics.js";
import type * as digest from "../digest.js";
import type * as digestActions from "../digestActions.js";
import type * as digestData from "../digestData.js";
import type * as discordBridge from "../discordBridge.js";
import type * as discordBridgeActions from "../discordBridgeActions.js";
import type * as discordBridgeNode from "../discordBridgeNode.js";
import type * as discoveries from "../discoveries.js";
import type * as docExtract from "../docExtract.js";
import type * as economy from "../economy.js";
import type * as email from "../email.js";
import type * as engagement from "../engagement.js";
import type * as events from "../events.js";
import type * as factions from "../factions.js";
import type * as faqs from "../faqs.js";
import type * as fleetRecords from "../fleetRecords.js";
import type * as galaxyBuilder from "../galaxyBuilder.js";
import type * as galaxyGates from "../galaxyGates.js";
import type * as galaxyLanes from "../galaxyLanes.js";
import type * as galaxyMap from "../galaxyMap.js";
import type * as groupSpace from "../groupSpace.js";
import type * as groups from "../groups.js";
import type * as honors from "../honors.js";
import type * as http from "../http.js";
import type * as labs from "../labs.js";
import type * as loreLibrary from "../loreLibrary.js";
import type * as messages from "../messages.js";
import type * as missions from "../missions.js";
import type * as newsletter from "../newsletter.js";
import type * as newsletterEmail from "../newsletterEmail.js";
import type * as nighthawk from "../nighthawk.js";
import type * as operator from "../operator.js";
import type * as progression from "../progression.js";
import type * as quest from "../quest.js";
import type * as rankAdmin from "../rankAdmin.js";
import type * as rateLimit from "../rateLimit.js";
import type * as sealedFiles from "../sealedFiles.js";
import type * as search from "../search.js";
import type * as sectorMap from "../sectorMap.js";
import type * as sectorMapMirror from "../sectorMapMirror.js";
import type * as seed from "../seed.js";
import type * as seedHelpers from "../seedHelpers.js";
import type * as serviceDossiers from "../serviceDossiers.js";
import type * as ships from "../ships.js";
import type * as signalForge from "../signalForge.js";
import type * as signals from "../signals.js";
import type * as siteAppearance from "../siteAppearance.js";
import type * as siteReviews from "../siteReviews.js";
import type * as sitemap from "../sitemap.js";
import type * as social from "../social.js";
import type * as socialLinks from "../socialLinks.js";
import type * as starLore from "../starLore.js";
import type * as starfighters from "../starfighters.js";
import type * as staticCovers from "../staticCovers.js";
import type * as storage from "../storage.js";
import type * as storageHelper from "../storageHelper.js";
import type * as store from "../store.js";
import type * as storyAdmin from "../storyAdmin.js";
import type * as stripe from "../stripe.js";
import type * as stripeCatalog from "../stripeCatalog.js";
import type * as stripeWebhook from "../stripeWebhook.js";
import type * as support from "../support.js";
import type * as tiers from "../tiers.js";
import type * as uploadBudget from "../uploadBudget.js";
import type * as usage from "../usage.js";
import type * as users from "../users.js";
import type * as vessels from "../vessels.js";
import type * as visuals from "../visuals.js";
import type * as wings from "../wings.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  achievements: typeof achievements;
  admin: typeof admin;
  aiAssistant: typeof aiAssistant;
  aiAssistantHelpers: typeof aiAssistantHelpers;
  aiCost: typeof aiCost;
  aiSpend: typeof aiSpend;
  arg: typeof arg;
  assets: typeof assets;
  atlas3d: typeof atlas3d;
  atlasSeed: typeof atlasSeed;
  auth: typeof auth;
  "auth/emailOtp": typeof auth_emailOtp;
  "auth/otpRateLimit": typeof auth_otpRateLimit;
  blog: typeof blog;
  canonFiles: typeof canonFiles;
  canonScanner: typeof canonScanner;
  canonScannerHelpers: typeof canonScannerHelpers;
  captainLog: typeof captainLog;
  changelog: typeof changelog;
  content: typeof content;
  contests: typeof contests;
  creatorHub: typeof creatorHub;
  cronJobs: typeof cronJobs;
  diagnostics: typeof diagnostics;
  digest: typeof digest;
  digestActions: typeof digestActions;
  digestData: typeof digestData;
  discordBridge: typeof discordBridge;
  discordBridgeActions: typeof discordBridgeActions;
  discordBridgeNode: typeof discordBridgeNode;
  discoveries: typeof discoveries;
  docExtract: typeof docExtract;
  economy: typeof economy;
  email: typeof email;
  engagement: typeof engagement;
  events: typeof events;
  factions: typeof factions;
  faqs: typeof faqs;
  fleetRecords: typeof fleetRecords;
  galaxyBuilder: typeof galaxyBuilder;
  galaxyGates: typeof galaxyGates;
  galaxyLanes: typeof galaxyLanes;
  galaxyMap: typeof galaxyMap;
  groupSpace: typeof groupSpace;
  groups: typeof groups;
  honors: typeof honors;
  http: typeof http;
  labs: typeof labs;
  loreLibrary: typeof loreLibrary;
  messages: typeof messages;
  missions: typeof missions;
  newsletter: typeof newsletter;
  newsletterEmail: typeof newsletterEmail;
  nighthawk: typeof nighthawk;
  operator: typeof operator;
  progression: typeof progression;
  quest: typeof quest;
  rankAdmin: typeof rankAdmin;
  rateLimit: typeof rateLimit;
  sealedFiles: typeof sealedFiles;
  search: typeof search;
  sectorMap: typeof sectorMap;
  sectorMapMirror: typeof sectorMapMirror;
  seed: typeof seed;
  seedHelpers: typeof seedHelpers;
  serviceDossiers: typeof serviceDossiers;
  ships: typeof ships;
  signalForge: typeof signalForge;
  signals: typeof signals;
  siteAppearance: typeof siteAppearance;
  siteReviews: typeof siteReviews;
  sitemap: typeof sitemap;
  social: typeof social;
  socialLinks: typeof socialLinks;
  starLore: typeof starLore;
  starfighters: typeof starfighters;
  staticCovers: typeof staticCovers;
  storage: typeof storage;
  storageHelper: typeof storageHelper;
  store: typeof store;
  storyAdmin: typeof storyAdmin;
  stripe: typeof stripe;
  stripeCatalog: typeof stripeCatalog;
  stripeWebhook: typeof stripeWebhook;
  support: typeof support;
  tiers: typeof tiers;
  uploadBudget: typeof uploadBudget;
  usage: typeof usage;
  users: typeof users;
  vessels: typeof vessels;
  visuals: typeof visuals;
  wings: typeof wings;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
