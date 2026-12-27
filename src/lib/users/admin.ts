import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { asDevicePlatform, asMaxDevices, asPlatformMode, type DevicePlatform, type MaxDevices, type PlatformMode } from "@/lib/devices/limits";
import { getLicenceHistory } from "@/lib/licences/server";

/** A signup this recent is tagged "New" in the user panel. */
export const NEW_USER_DAYS = 7;
/** Online = a heartbeat (PresencePing, about once a minute) within this window. */
export const ONLINE_WINDOW_MS = 150_000;
const isOnline = (seen: string | null | undefined, now = Date.now()) => !!seen && now - new Date(seen).getTime() < ONLINE_WINDOW_MS;

export function isNewUser(createdAt: string, now: number = Date.now()) {
  return now - new Date(createdAt).getTime() < NEW_USER_DAYS * 24 * 60 * 60 * 1000;
}

export type UserStatus = "suspended" | "unconfirmed" | "awaiting" | "active" | "revoked" | "burned" | "none";
export const USER_STATUSES: UserStatus[] = ["suspended", "unconfirmed", "awaiting", "active", "revoked", "burned", "none"];

export type AdminUserRow = {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
  /** Signed up within NEW_USER_DAYS. */
  isNew: boolean;
  lastSignInAt: string | null;
  lastActivityAt: string | null;
  confirmed: boolean;
  licence: { code: string; status: "active" | "revoked" | "burned"; activatedAt: string | null } | null;
  pendingRequests: number;
  lessonsDone: number;
  openTickets: number;
  status: UserStatus;
  /** Seen in the app within ONLINE_WINDOW_MS (migration 0062), and when last seen. */
  online: boolean;
  lastSeenAt: string | null;
  /** Profile details (migration 0061); null when not given. */
  phone: string | null;
  birthDate: string | null;
};

type AuthUser = { id: string; email?: string; created_at: string; email_confirmed_at?: string | null; last_sign_in_at?: string | null; banned_until?: string | null };

const isBanned = (u: AuthUser) => Boolean(u.banned_until && new Date(u.banned_until) > new Date());

const PAGE = 200;
const MAX_USERS = 2000;
const ROW_CAP = 20000;

async function allAuthUsers(admin: SupabaseClient): Promise<AuthUser[]> {
  const out: AuthUser[] = [];
  for (let page = 1; out.length < MAX_USERS; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE });
    if (error || !data) break;
    out.push(...(data.users as AuthUser[]));
    if (data.users.length < PAGE) break;
  }
  return out;
}

function latest(a: string | null, b: string | null | undefined) {
  if (!b) return a;
  return !a || b > a ? b : a;
}

/** Every user with their status. The status filter and the text search are applied by the caller. */
export async function listUsersForAdmin(admin: SupabaseClient): Promise<AdminUserRow[]> {
  const [users, profiles, licences, requests, progress, tickets, presence] = await Promise.all([
    allAuthUsers(admin),
    // phone / birth_date come from migration 0061; without it the plain select still lists everyone.
    admin
      .from("profiles")
      .select("id, name, phone, birth_date")
      .limit(ROW_CAP)
      .then((r) => (r.error ? admin.from("profiles").select("id, name").limit(ROW_CAP) : r)),
    admin.from("licences").select("user_id, code, status, activated_at").neq("status", "replaced").limit(ROW_CAP),
    admin.from("purchase_requests").select("user_id, status").in("status", ["new", "contacted"]).not("user_id", "is", null).limit(ROW_CAP),
    admin.from("lesson_progress").select("user_id, completed_at").eq("is_done", true).limit(ROW_CAP),
    admin.from("support_tickets").select("user_id").eq("status", "open").limit(ROW_CAP),
    admin.from("user_presence").select("user_id, last_seen_at").limit(ROW_CAP),
  ]);

  const seenBy = new Map(((presence.data ?? []) as { user_id: string; last_seen_at: string }[]).map((p) => [p.user_id, p.last_seen_at]));
  const profileBy = new Map(((profiles.data ?? []) as { id: string; name: string | null; phone?: string | null; birth_date?: string | null }[]).map((p) => [p.id, p]));
  const licenceBy = new Map((licences.data ?? []).map((l) => [l.user_id as string, l as { code: string; status: "active" | "revoked" | "burned"; activated_at: string | null }]));
  const count = (rows: { user_id: string | null }[] | null) => {
    const map = new Map<string, number>();
    for (const r of rows ?? []) if (r.user_id) map.set(r.user_id, (map.get(r.user_id) ?? 0) + 1);
    return map;
  };
  const pending = count(requests.data as { user_id: string | null }[] | null);
  const open = count(tickets.data as { user_id: string | null }[] | null);
  const done = count(progress.data as { user_id: string | null }[] | null);
  const lastDone = new Map<string, string>();
  for (const r of (progress.data ?? []) as { user_id: string; completed_at: string | null }[]) {
    if (r.completed_at && r.completed_at > (lastDone.get(r.user_id) ?? "")) lastDone.set(r.user_id, r.completed_at);
  }

  return users
    .map((u): AdminUserRow => {
      const licence = licenceBy.get(u.id);
      const confirmed = Boolean(u.email_confirmed_at);
      const pendingRequests = pending.get(u.id) ?? 0;
      const status: UserStatus = isBanned(u) ? "suspended" : !confirmed ? "unconfirmed" : licence ? licence.status : pendingRequests > 0 ? "awaiting" : "none";
      return {
        id: u.id,
        email: u.email ?? "",
        name: profileBy.get(u.id)?.name ?? null,
        createdAt: u.created_at,
        isNew: isNewUser(u.created_at),
        lastSignInAt: u.last_sign_in_at ?? null,
        lastActivityAt: latest(latest(latest(null, u.last_sign_in_at), lastDone.get(u.id)), seenBy.get(u.id)),
        confirmed,
        licence: licence ? { code: licence.code, status: licence.status, activatedAt: licence.activated_at } : null,
        pendingRequests,
        lessonsDone: done.get(u.id) ?? 0,
        openTickets: open.get(u.id) ?? 0,
        status,
        online: isOnline(seenBy.get(u.id)),
        lastSeenAt: seenBy.get(u.id) ?? null,
        phone: profileBy.get(u.id)?.phone ?? null,
        birthDate: profileBy.get(u.id)?.birth_date ?? null,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type UserEventKind = "signup" | "confirmed" | "licenceIssued" | "licenceActivated" | "request" | "libraryGrant" | "lessonDone" | "bookmark" | "review" | "device" | "ticket";
export type UserEvent = { at: string; kind: UserEventKind; detail: string };

export type UserDetail = {
  row: AdminUserRow;
  licence: { code: string; status: "active" | "revoked" | "burned"; holderName: string; issuedAt: string; activatedAt: string | null; maxDevices: MaxDevices; platformMode: PlatformMode } | null;
  /** Devices the licence is active on right now (at most its limit). */
  devices: { id: string; label: string | null; platform: DevicePlatform | null; activatedAt: string; lastSeenAt: string }[];
  /** Licences burned by a replacement, newest first. */
  licenceHistory: { code: string; issuedAt: string; replacedAt: string | null }[];
  banned: boolean;
  /** Can see items marked Preview (a row in public.creators). */
  creator: boolean;
  library: { productId: string; title: string }[];
  counters: { lessons: number; plannerDone: number; bookmarks: number; reviews: number; products: number };
  tickets: { id: string; subject: string; status: "open" | "answered" | "closed"; updatedAt: string }[];
  events: UserEvent[];
};

type Item = { title?: string; format?: string; quantity?: number };

/** One user with everything recorded about them, newest event first. */
export async function getUserDetail(admin: SupabaseClient, id: string): Promise<UserDetail | null> {
  const { data: auth } = await admin.auth.admin.getUserById(id);
  const user = auth?.user as AuthUser | undefined;
  if (!user) return null;

  const [profile, licence, requests, library, progress, bookmarks, reviews, planner, devices, tickets, creator, presenceRow, seats, licenceHistory] = await Promise.all([
    admin
      .from("profiles")
      .select("name, phone, birth_date")
      .eq("id", id)
      .maybeSingle()
      .then((r) => (r.error ? admin.from("profiles").select("name").eq("id", id).maybeSingle() : r)),
    admin.from("licences").select("code, status, holder_name, max_devices, platform_mode, issued_at, activated_at").eq("user_id", id).neq("status", "replaced").maybeSingle(),
    admin.from("purchase_requests").select("items, total, status, created_at").eq("user_id", id),
    admin.from("user_library").select("granted_at, product_id, product:products(title)").eq("user_id", id),
    admin.from("lesson_progress").select("lesson_id, completed_at").eq("user_id", id).eq("is_done", true),
    admin.from("lesson_bookmarks").select("lesson_id, created_at").eq("user_id", id),
    admin.from("course_reviews").select("rating, comment, created_at").eq("user_id", id),
    admin.from("planner_tasks").select("is_done").eq("user_id", id).limit(ROW_CAP),
    admin.from("device_events").select("kind, user_agent, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(200),
    admin.from("support_tickets").select("id, subject, status, created_at, updated_at").eq("user_id", id).order("updated_at", { ascending: false }),
    admin.from("creators").select("user_id").eq("user_id", id).maybeSingle(),
    admin.from("user_presence").select("last_seen_at").eq("user_id", id).maybeSingle(),
    admin.from("account_devices").select("id, user_agent, platform, created_at, last_seen_at").eq("user_id", id).is("removed_at", null).order("created_at", { ascending: true }),
    getLicenceHistory(admin, id),
  ]);

  const lessonIds = [...new Set([...(progress.data ?? []), ...(bookmarks.data ?? [])].map((r) => r.lesson_id as string))];
  const lessonTitles = new Map<string, string>();
  if (lessonIds.length > 0) {
    const { data } = await admin.from("course_lessons").select("id, title").in("id", lessonIds);
    for (const l of data ?? []) lessonTitles.set(l.id as string, l.title as string);
  }
  const lessonName = (lessonId: string) => lessonTitles.get(lessonId) ?? lessonId;

  const events: UserEvent[] = [{ at: user.created_at, kind: "signup", detail: user.email ?? "" }];
  if (user.email_confirmed_at) events.push({ at: user.email_confirmed_at, kind: "confirmed", detail: "" });
  const lic = licence.data as { code: string; status: "active" | "revoked" | "burned"; holder_name: string; max_devices: number; platform_mode: string; issued_at: string; activated_at: string | null } | null;
  if (lic) {
    events.push({ at: lic.issued_at, kind: "licenceIssued", detail: lic.code });
    if (lic.activated_at) events.push({ at: lic.activated_at, kind: "licenceActivated", detail: lic.code });
  }
  for (const r of (requests.data ?? []) as { items: Item[]; total: number; status: string; created_at: string }[]) {
    const titles = (r.items ?? []).map((i) => `${i.title ?? ""}${i.quantity && i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join("; ");
    events.push({ at: r.created_at, kind: "request", detail: `${titles} | ${r.total} | ${r.status}` });
  }
  const libraryRows = (library.data ?? []) as unknown as { granted_at: string; product_id: string; product: { title: string } | null }[];
  for (const l of libraryRows) {
    events.push({ at: l.granted_at, kind: "libraryGrant", detail: l.product?.title ?? "" });
  }
  for (const p of (progress.data ?? []) as { lesson_id: string; completed_at: string | null }[]) {
    if (p.completed_at) events.push({ at: p.completed_at, kind: "lessonDone", detail: lessonName(p.lesson_id) });
  }
  for (const b of (bookmarks.data ?? []) as { lesson_id: string; created_at: string }[]) {
    events.push({ at: b.created_at, kind: "bookmark", detail: lessonName(b.lesson_id) });
  }
  for (const r of (reviews.data ?? []) as { rating: number; comment: string | null; created_at: string }[]) {
    events.push({ at: r.created_at, kind: "review", detail: `${r.rating}/5${r.comment ? ` ${r.comment}` : ""}` });
  }
  for (const d of (devices.data ?? []) as { kind: string; user_agent: string | null; created_at: string }[]) {
    events.push({ at: d.created_at, kind: "device", detail: `${d.kind}${d.user_agent ? ` | ${d.user_agent.slice(0, 80)}` : ""}` });
  }
  const ticketRows = (tickets.data ?? []) as { id: string; subject: string; status: "open" | "answered" | "closed"; created_at: string; updated_at: string }[];
  for (const t of ticketRows) events.push({ at: t.created_at, kind: "ticket", detail: t.subject });
  events.sort((a, b) => b.at.localeCompare(a.at));

  const plannerRows = (planner.data ?? []) as { is_done: boolean }[];
  const confirmed = Boolean(user.email_confirmed_at);
  const pendingRequests = ((requests.data ?? []) as { status: string }[]).filter((r) => r.status === "new" || r.status === "contacted").length;
  const status: UserStatus = isBanned(user) ? "suspended" : !confirmed ? "unconfirmed" : lic ? lic.status : pendingRequests > 0 ? "awaiting" : "none";

  return {
    row: {
      id,
      email: user.email ?? "",
      name: (profile.data as { name: string | null } | null)?.name ?? null,
      createdAt: user.created_at,
      isNew: isNewUser(user.created_at),
      lastSignInAt: user.last_sign_in_at ?? null,
      lastActivityAt: events.find((e) => e.kind !== "signup" && e.kind !== "licenceIssued" && e.kind !== "libraryGrant")?.at ?? user.last_sign_in_at ?? null,
      confirmed,
      licence: lic ? { code: lic.code, status: lic.status, activatedAt: lic.activated_at } : null,
      pendingRequests,
      lessonsDone: (progress.data ?? []).length,
      openTickets: ticketRows.filter((t) => t.status === "open").length,
      status,
      online: isOnline((presenceRow.data as { last_seen_at?: string } | null)?.last_seen_at),
      lastSeenAt: (presenceRow.data as { last_seen_at?: string } | null)?.last_seen_at ?? null,
      phone: (profile.data as { phone?: string | null } | null)?.phone ?? null,
      birthDate: (profile.data as { birth_date?: string | null } | null)?.birth_date ?? null,
    },
    licence: lic ? { code: lic.code, status: lic.status, holderName: lic.holder_name, issuedAt: lic.issued_at, activatedAt: lic.activated_at, maxDevices: asMaxDevices(lic.max_devices), platformMode: asPlatformMode(lic.platform_mode) } : null,
    devices: ((seats.data ?? []) as { id: string; user_agent: string | null; platform: string | null; created_at: string; last_seen_at: string }[]).map((d) => ({ id: d.id, label: d.user_agent, platform: asDevicePlatform(d.platform), activatedAt: d.created_at, lastSeenAt: d.last_seen_at })),
    licenceHistory,
    banned: isBanned(user),
    creator: Boolean(creator.data),
    library: libraryRows.map((l) => ({ productId: l.product_id, title: l.product?.title ?? "" })),
    counters: {
      lessons: (progress.data ?? []).length,
      plannerDone: plannerRows.filter((p) => p.is_done).length,
      bookmarks: (bookmarks.data ?? []).length,
      reviews: (reviews.data ?? []).length,
      products: (library.data ?? []).length,
    },
    tickets: ticketRows.map((t) => ({ id: t.id, subject: t.subject, status: t.status, updatedAt: t.updated_at })),
    events,
  };
}

export type LicenceControlRow = {
  userId: string;
  email: string;
  holder: string;
  code: string;
  status: "active" | "revoked" | "burned";
  maxDevices: MaxDevices;
  platformMode: PlatformMode;
  devices: number;
};

/** Every current licence with its owner's email and how many devices it is active on, for the bulk licence page. */
export async function listLicencesForControl(admin: SupabaseClient): Promise<LicenceControlRow[]> {
  const [{ data: licences }, { data: seats }, users] = await Promise.all([
    admin.from("licences").select("user_id, code, holder_name, status, max_devices, platform_mode, issued_at").neq("status", "replaced").order("issued_at", { ascending: false }).limit(ROW_CAP),
    admin.from("account_devices").select("user_id").is("removed_at", null).limit(ROW_CAP),
    allAuthUsers(admin),
  ]);
  const emails = new Map(users.map((u) => [u.id, u.email ?? ""]));
  const used = new Map<string, number>();
  for (const s of (seats ?? []) as { user_id: string }[]) used.set(s.user_id, (used.get(s.user_id) ?? 0) + 1);
  return ((licences ?? []) as { user_id: string; code: string; holder_name: string; status: "active" | "revoked" | "burned"; max_devices: number; platform_mode: string }[]).map((l) => ({
    userId: l.user_id,
    email: emails.get(l.user_id) ?? "",
    holder: l.holder_name,
    code: l.code,
    status: l.status,
    maxDevices: asMaxDevices(l.max_devices),
    platformMode: asPlatformMode(l.platform_mode),
    devices: used.get(l.user_id) ?? 0,
  }));
}

export type QueueRequest = { id: string; items: string; total: number; status: string; createdAt: string };
export type ApprovalQueue = {
  awaiting: { user: AdminUserRow; requests: QueueRequest[] }[];
  unconfirmed: AdminUserRow[];
};

/** Everything that is waiting for an admin: open purchase requests (with the user they belong to) and accounts whose email is unconfirmed. */
export async function getApprovalQueue(admin: SupabaseClient): Promise<ApprovalQueue> {
  const [users, requests] = await Promise.all([
    listUsersForAdmin(admin),
    admin.from("purchase_requests").select("id, user_id, items, total, status, created_at").in("status", ["new", "contacted"]).not("user_id", "is", null).order("created_at", { ascending: true }).limit(ROW_CAP),
  ]);
  const byUser = new Map<string, QueueRequest[]>();
  for (const r of (requests.data ?? []) as { id: string; user_id: string; items: Item[]; total: number; status: string; created_at: string }[]) {
    const items = (r.items ?? []).map((i) => `${i.title ?? ""}${i.quantity && i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join("; ");
    byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), { id: r.id, items, total: r.total, status: r.status, createdAt: r.created_at }]);
  }
  return {
    awaiting: users.filter((u) => byUser.has(u.id) && u.status !== "suspended").map((user) => ({ user, requests: byUser.get(user.id)! })),
    unconfirmed: users.filter((u) => u.status === "unconfirmed"),
  };
}

/** How many signed-in users are in the app right now. */
export async function countOnlineUsers(admin: SupabaseClient): Promise<number> {
  const { count } = await admin
    .from("user_presence")
    .select("user_id", { count: "exact", head: true })
    .gte("last_seen_at", new Date(Date.now() - ONLINE_WINDOW_MS).toISOString());
  return count ?? 0;
}
