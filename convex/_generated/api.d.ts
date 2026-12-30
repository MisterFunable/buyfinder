/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as cloud from "../cloud.js";
import type * as crawler from "../crawler.js";
import type * as crons from "../crons.js";
import type * as figures from "../figures.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_googleToken from "../lib/googleToken.js";
import type * as listings from "../listings.js";
import type * as status from "../status.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  cloud: typeof cloud;
  crawler: typeof crawler;
  crons: typeof crons;
  figures: typeof figures;
  "lib/access": typeof lib_access;
  "lib/googleToken": typeof lib_googleToken;
  listings: typeof listings;
  status: typeof status;
  users: typeof users;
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
