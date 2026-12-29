import { post } from "./api";

export type Role = "PATIENT" | "ORGANIZATION" | "DONOR";
export type SignedIn = { id: number; role: Role | null; username: string; status: string };

const FORMS: Record<Role, string> = {
  PATIENT: "/patient/request",
  ORGANIZATION: "/organization/register",
  DONOR: "/donor/register",
};
const HOMES: Record<Role, string> = {
  PATIENT: "/patient",
  ORGANIZATION: "/organization",
  DONOR: "/donor",
};

// What the visitor chose on the home page, so nobody is asked twice.
export const rememberRole = (role: string | null) => {
  if (role && role.toUpperCase() in FORMS) sessionStorage.setItem("as", role.toUpperCase());
};

export async function chooseRole(role: Role): Promise<string> {
  await post("/api/roles/assign-role", { role });
  sessionStorage.removeItem("as");
  return FORMS[role];
}

// Remembers who signed in and returns the page they should see next.
export async function startSession(user: SignedIn): Promise<string> {
  localStorage.setItem("id", String(user.id));

  if (!user.role) {
    const chosen = sessionStorage.getItem("as") as Role | null;
    return chosen ? chooseRole(chosen).catch(() => "/welcome") : "/welcome";
  }
  return user.status === "ACTIVE" ? HOMES[user.role] : FORMS[user.role];
}

// Throws if the server didn't end the session, so nobody is told they are signed
// out while the cookie still works.
export async function endSession() {
  await post("/api/logout");
  localStorage.clear();
  sessionStorage.clear();
}
