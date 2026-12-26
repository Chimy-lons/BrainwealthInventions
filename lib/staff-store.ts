export type StaffStatus = "Available" | "On Break" | "On Leave" | "Sick";

export const STAFF_STATUSES: StaffStatus[] = [
  "Available",
  "On Break",
  "On Leave",
  "Sick",
];

export interface StaffMember {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: string;
  status?: StaffStatus;
  activeDays?: number;
  referenceNote?: string;
  photo?: string;
  createdAt: string;
}

const KV_KEY = "brainwealth:staff";

const globalForStaff = globalThis as unknown as {
  __bwStaffStore?: StaffMember[];
};

function getKvConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ""), token };
  }
  return null;
}

function getMemoryStore(): StaffMember[] {
  if (!globalForStaff.__bwStaffStore) {
    globalForStaff.__bwStaffStore = [];
  }
  return globalForStaff.__bwStaffStore;
}

export async function listStaff(): Promise<StaffMember[]> {
  const kv = getKvConfig();
  if (!kv) {
    return [...getMemoryStore()];
  }

  const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_KEY)}`, {
    headers: { Authorization: `Bearer ${kv.token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`KV read failed with status ${res.status}`);
  }

  const data = (await res.json()) as { result: unknown };
  if (!data.result) return [];

  let parsed: unknown = data.result;
  if (typeof parsed === "string") {
    parsed = JSON.parse(parsed);
  }
  if (typeof parsed === "string") {
    parsed = JSON.parse(parsed);
  }
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter(
    (item): item is StaffMember =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof (item as StaffMember).id === "string" &&
      typeof (item as StaffMember).name === "string"
  );
}

async function saveStaffList(staff: StaffMember[]): Promise<void> {
  const kv = getKvConfig();
  if (!kv) {
    globalForStaff.__bwStaffStore = staff;
    return;
  }

  const res = await fetch(kv.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${kv.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", KV_KEY, JSON.stringify(staff)]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`KV write failed with status ${res.status}`);
  }
}

function normalizeActiveDays(value: unknown, fallback = 5): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(5, Math.max(0, Math.round(num)));
}

export async function addStaffMember(input: {
  name: string;
  email?: string;
  phone: string;
  role: string;
  status?: StaffStatus;
  activeDays?: number;
  referenceNote?: string;
  photo?: string;
}): Promise<StaffMember> {
  const current = await listStaff();
  const cleanPhoto = input.photo?.trim();
  const cleanEmail = input.email?.trim();
  const cleanRef = input.referenceNote?.trim();
  const member: StaffMember = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    ...(cleanEmail ? { email: cleanEmail } : {}),
    phone: input.phone.trim(),
    role: input.role.trim(),
    status: input.status ?? "Available",
    activeDays: normalizeActiveDays(input.activeDays, 5),
    ...(cleanRef ? { referenceNote: cleanRef } : {}),
    ...(cleanPhoto ? { photo: cleanPhoto } : {}),
    createdAt: new Date().toISOString(),
  };
  await saveStaffList([...current, member]);
  return member;
}

export async function updateStaffMember(
  id: string,
  input: {
    name?: string;
    email?: string;
    phone?: string;
    role?: string;
    status?: StaffStatus;
    activeDays?: number;
    referenceNote?: string;
    photo?: string;
  }
): Promise<StaffMember | null> {
  const current = await listStaff();
  const index = current.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }

  const existing = current[index];
  const hasPhotoField = input.photo !== undefined;
  const cleanPhoto = hasPhotoField ? input.photo?.trim() : existing.photo;
  const cleanEmail =
    input.email !== undefined ? input.email.trim() : existing.email;
  const cleanRef =
    input.referenceNote !== undefined
      ? input.referenceNote.trim()
      : existing.referenceNote;
  const updated: StaffMember = {
    id: existing.id,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    ...(cleanEmail ? { email: cleanEmail } : {}),
    phone: input.phone !== undefined ? input.phone.trim() : existing.phone,
    role: input.role !== undefined ? input.role.trim() : existing.role,
    status: input.status ?? existing.status ?? "Available",
    activeDays:
      input.activeDays !== undefined
        ? normalizeActiveDays(input.activeDays, existing.activeDays ?? 5)
        : (existing.activeDays ?? 5),
    ...(cleanRef ? { referenceNote: cleanRef } : {}),
    ...(cleanPhoto ? { photo: cleanPhoto } : {}),
    createdAt: existing.createdAt,
  };

  const next = [...current];
  next[index] = updated;
  await saveStaffList(next);
  return updated;
}

export async function bulkUpdateStaffSheet(
  rows: Array<{
    id: string;
    email?: string;
    phone?: string;
    status?: StaffStatus;
    activeDays?: number;
    referenceNote?: string;
  }>
): Promise<StaffMember[]> {
  const current = await listStaff();
  const updatesById = new Map(rows.map((row) => [row.id, row]));

  const next = current.map((existing) => {
    const patch = updatesById.get(existing.id);
    if (!patch) return existing;

    const cleanRef =
      patch.referenceNote !== undefined
        ? patch.referenceNote.trim()
        : existing.referenceNote;
    const cleanEmail =
      patch.email !== undefined ? patch.email.trim() : existing.email;
    const cleanPhone =
      patch.phone !== undefined && patch.phone.trim()
        ? patch.phone.trim()
        : existing.phone;

    const updated: StaffMember = {
      id: existing.id,
      name: existing.name,
      ...(cleanEmail ? { email: cleanEmail } : {}),
      phone: cleanPhone,
      role: existing.role,
      status: patch.status ?? existing.status ?? "Available",
      activeDays:
        patch.activeDays !== undefined
          ? normalizeActiveDays(patch.activeDays, existing.activeDays ?? 5)
          : (existing.activeDays ?? 5),
      ...(cleanRef ? { referenceNote: cleanRef } : {}),
      ...(existing.photo ? { photo: existing.photo } : {}),
      createdAt: existing.createdAt,
    };
    return updated;
  });

  await saveStaffList(next);
  return next;
}

export async function reorderStaffMembers(
  orderedIds: string[]
): Promise<StaffMember[]> {
  const current = await listStaff();
  const byId = new Map(current.map((member) => [member.id, member]));
  const reordered: StaffMember[] = [];
  const seen = new Set<string>();

  for (const id of orderedIds) {
    const member = byId.get(id);
    if (member && !seen.has(id)) {
      reordered.push(member);
      seen.add(id);
    }
  }

  for (const member of current) {
    if (!seen.has(member.id)) {
      reordered.push(member);
    }
  }

  await saveStaffList(reordered);
  return reordered;
}

export async function removeStaffMember(id: string): Promise<boolean> {
  const current = await listStaff();
  const next = current.filter((item) => item.id !== id);
  if (next.length === current.length) {
    return false;
  }
  await saveStaffList(next);
  return true;
}
