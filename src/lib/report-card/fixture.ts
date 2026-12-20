// Dev-only sample profile so the report card page and card can be exercised
// without spending Apify credits. Only reachable when NODE_ENV !== "production"
// (see profile.ts) — it must never answer a real lookup in production.

import type { ApifyProfileDetails, ApifyProfilePost } from "@/lib/apify";

const DAY = 86_400_000;

function post(i: number, p: Partial<ApifyProfilePost>): ApifyProfilePost {
  return {
    shortCode: `demo${i}`,
    url: `https://www.instagram.com/p/demo${i}/`,
    timestamp: new Date(Date.now() - (i * 2.6 + 1) * DAY).toISOString(),
    ...p,
  };
}

export const DEMO_HANDLE = "demo_creator";

export const demoProfile: ApifyProfileDetails = {
  username: DEMO_HANDLE,
  fullName: "Aanya Sharma",
  biography: "Skincare, minus the noise.",
  followersCount: 28_400,
  followsCount: 912,
  postsCount: 341,
  verified: false,
  private: false,
  latestPosts: [
    post(0, { type: "Video", productType: "clips", likesCount: 1480, commentsCount: 96, videoPlayCount: 52_100, caption: "3 things I stopped putting on my face this year (and what my skin did)" }),
    post(1, { type: "Image", likesCount: 690, commentsCount: 21, caption: "Sunday shelf reset" }),
    post(2, { type: "Video", productType: "clips", likesCount: 2310, commentsCount: 188, videoPlayCount: 88_400, caption: "I tried the viral ice-roller for 14 days so you don't have to" }),
    post(3, { type: "Sidecar", likesCount: 540, commentsCount: 17, caption: "Ingredient cheat sheet, save this" }),
    post(4, { type: "Video", productType: "clips", likesCount: 1190, commentsCount: 64, videoPlayCount: 41_000, caption: "GRWM for a wedding in 40 degree heat" }),
    post(5, { type: "Image", likesCount: 610, commentsCount: 12, caption: "New in" }),
    post(6, { type: "Video", productType: "clips", likesCount: 1760, commentsCount: 121, videoPlayCount: 63_900, caption: "Dermatologist reacts to my routine" }),
    post(7, { type: "Sidecar", likesCount: 470, commentsCount: 14, caption: "Monsoon skincare, 5 swaps" }),
    post(8, { type: "Image", likesCount: 520, commentsCount: 9, caption: "Weekend" }),
    post(9, { type: "Video", productType: "clips", likesCount: 980, commentsCount: 52, videoPlayCount: 30_200, caption: "Lip oil ranking, brutally honest" }),
    post(10, { type: "Image", likesCount: 430, commentsCount: 8, caption: "Coffee and a face mask" }),
    post(11, { type: "Video", productType: "clips", likesCount: 1320, commentsCount: 77, videoPlayCount: 47_800, caption: "What ₹500 gets you at the pharmacy" }),
  ],
};
