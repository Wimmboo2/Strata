const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

export const siteUrl = configured || "https://strata-opal-mu.vercel.app";
