/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounts from "../accounts.js";
import type * as billing from "../billing.js";
import type * as billingActions from "../billingActions.js";
import type * as crons from "../crons.js";
import type * as demo from "../demo.js";
import type * as exports from "../exports.js";
import type * as http from "../http.js";
import type * as jobs from "../jobs.js";
import type * as jobsInternal from "../jobsInternal.js";
import type * as lib_aiProvider from "../lib/aiProvider.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_contentHashClaim from "../lib/contentHashClaim.js";
import type * as lib_jsonParse from "../lib/jsonParse.js";
import type * as lib_mustHaveSignal from "../lib/mustHaveSignal.js";
import type * as lib_ocr from "../lib/ocr.js";
import type * as lib_paddleSignature from "../lib/paddleSignature.js";
import type * as lib_pdfExtract from "../lib/pdfExtract.js";
import type * as lib_platform from "../lib/platform.js";
import type * as lib_quota from "../lib/quota.js";
import type * as lib_quotaAllocate from "../lib/quotaAllocate.js";
import type * as lib_quotaLifecycle from "../lib/quotaLifecycle.js";
import type * as lib_rubric from "../lib/rubric.js";
import type * as lib_rubricGenLimit from "../lib/rubricGenLimit.js";
import type * as lib_scoring from "../lib/scoring.js";
import type * as notifications from "../notifications.js";
import type * as overview from "../overview.js";
import type * as platform from "../platform.js";
import type * as retention from "../retention.js";
import type * as rubricActions from "../rubricActions.js";
import type * as screening from "../screening.js";
import type * as screeningActions from "../screeningActions.js";
import type * as screeningInternal from "../screeningInternal.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accounts: typeof accounts;
  billing: typeof billing;
  billingActions: typeof billingActions;
  crons: typeof crons;
  demo: typeof demo;
  exports: typeof exports;
  http: typeof http;
  jobs: typeof jobs;
  jobsInternal: typeof jobsInternal;
  "lib/aiProvider": typeof lib_aiProvider;
  "lib/auth": typeof lib_auth;
  "lib/contentHashClaim": typeof lib_contentHashClaim;
  "lib/jsonParse": typeof lib_jsonParse;
  "lib/mustHaveSignal": typeof lib_mustHaveSignal;
  "lib/ocr": typeof lib_ocr;
  "lib/paddleSignature": typeof lib_paddleSignature;
  "lib/pdfExtract": typeof lib_pdfExtract;
  "lib/platform": typeof lib_platform;
  "lib/quota": typeof lib_quota;
  "lib/quotaAllocate": typeof lib_quotaAllocate;
  "lib/quotaLifecycle": typeof lib_quotaLifecycle;
  "lib/rubric": typeof lib_rubric;
  "lib/rubricGenLimit": typeof lib_rubricGenLimit;
  "lib/scoring": typeof lib_scoring;
  notifications: typeof notifications;
  overview: typeof overview;
  platform: typeof platform;
  retention: typeof retention;
  rubricActions: typeof rubricActions;
  screening: typeof screening;
  screeningActions: typeof screeningActions;
  screeningInternal: typeof screeningInternal;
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
