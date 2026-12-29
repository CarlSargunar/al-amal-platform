import type { NextConfig } from "next";

// The addresses used before the redesign. Sign-in emails still link to the
// magic-link one, and its ?token= is passed on.
const moved: Record<string, string> = {
  "/pages/auth/magic-link": "/login/link",
  "/pages/auth/login": "/login",
  "/pages/auth/choose-role": "/welcome",
  "/pages/forms/patient": "/patient/request",
  "/pages/forms/donor": "/donor/register",
  "/pages/forms/organizations": "/organization/register",
  "/pages/dashboards/patient": "/patient",
  "/pages/dashboards/donor": "/donor",
  "/pages/dashboards/donor/MyDonation": "/donor/donations",
  "/pages/dashboards/organization": "/organization",
  // The organization's number is no longer in the address.
  "/pages/dashboards/organization/:id/:page(inventory|requests|campaigns|settings)": "/organization/:page",
  "/pages/dashboards/organization/:id/campaigns/new": "/organization/campaigns",
};

const nextConfig: NextConfig = {
  redirects: async () =>
    Object.entries(moved).map(([source, destination]) => ({ source, destination, permanent: false })),
};

export default nextConfig;
