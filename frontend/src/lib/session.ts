import { API_BASE } from "./api";

const FORMS: Record<string, string> = {
  PATIENT: "/pages/forms/patient",
  ORGANIZATION: "/pages/forms/organizations",
  DONOR: "/pages/forms/donor",
};

type SignedIn = { id: number; role: string | null; username: string; status: string };

// Remembers who signed in and returns the page they should see next.
export async function startSession(user: SignedIn): Promise<string> {
  localStorage.setItem("id", String(user.id));
  localStorage.setItem("role", user.role ?? "");
  localStorage.setItem("username", user.username);
  localStorage.setItem("status", user.status);

  if (!user.role) return "/pages/auth/choose-role";
  if (user.status !== "ACTIVE") return FORMS[user.role];

  if (user.role === "ORGANIZATION") {
    const res = await fetch(`${API_BASE}/api/organizations/by-user/${user.id}`);
    if (res.ok) localStorage.setItem("orgId", String((await res.json()).id));
  }
  return `/pages/dashboards/${user.role.toLowerCase()}`;
}

// Throws if the server didn't end the session, so nobody is told they are signed
// out while the cookie still works.
export async function endSession() {
  const res = await fetch(`${API_BASE}/api/logout`, { method: "POST" });
  if (!res.ok) throw new Error("logout failed");
  localStorage.clear();
}
