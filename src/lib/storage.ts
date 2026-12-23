import fs from "node:fs/promises";
import path from "node:path";
import { INITIAL_STAFF } from "./seed";
import { StaffInput, StaffMember } from "./types";

const KV_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const KV_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const KV_KEY = "brainwealth:staff";

const isVercel = Boolean(process.env.VERCEL);
const LOCAL_DATA_PATH = path.join(process.cwd(), "data", "staff.json");
const VERCEL_TMP_PATH = "/tmp/brainwealth-staff.json";

export type StorageMode = "kv" | "local" | "ephemeral";

export function getStorageMode(): StorageMode {
  if (KV_URL && KV_TOKEN) return "kv";
  if (isVercel) return "ephemeral";
  return "local";
}

async function kvRequest<T>(command: unknown[]): Promise<T> {
  const res = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`KV request failed with status ${res.status}`);
  }

  const data = (await res.json()) as { result: T };
  return data.result;
}

async function readLocalFile(filePath: string): Promise<StaffMember[] | null> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StaffMember[]) : null;
  } catch {
    return null;
  }
}

async function writeLocalFile(
  filePath: string,
  staff: StaffMember[]
): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(staff, null, 2), "utf-8");
}

export async function getAllStaff(): Promise<StaffMember[]> {
  const mode = getStorageMode();

  if (mode === "kv") {
    const raw = await kvRequest<string | null>(["GET", KV_KEY]);
    if (!raw) {
      await kvRequest(["SET", KV_KEY, JSON.stringify(INITIAL_STAFF)]);
      return INITIAL_STAFF;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StaffMember[]) : INITIAL_STAFF;
  }

  if (mode === "ephemeral") {
    const tmpData = await readLocalFile(VERCEL_TMP_PATH);
    if (tmpData) return tmpData;
    const bundledData = await readLocalFile(LOCAL_DATA_PATH);
    const seed = bundledData ?? INITIAL_STAFF;
    await writeLocalFile(VERCEL_TMP_PATH, seed);
    return seed;
  }

  const localData = await readLocalFile(LOCAL_DATA_PATH);
  if (localData) return localData;

  await writeLocalFile(LOCAL_DATA_PATH, INITIAL_STAFF);
  return INITIAL_STAFF;
}

async function saveAllStaff(staff: StaffMember[]): Promise<void> {
  const mode = getStorageMode();

  if (mode === "kv") {
    await kvRequest(["SET", KV_KEY, JSON.stringify(staff)]);
    return;
  }

  if (mode === "ephemeral") {
    await writeLocalFile(VERCEL_TMP_PATH, staff);
    return;
  }

  await writeLocalFile(LOCAL_DATA_PATH, staff);
}

export async function createStaff(input: StaffInput): Promise<StaffMember> {
  const staffList = await getAllStaff();
  const now = new Date().toISOString();
  const newMember: StaffMember = {
    id: `staff-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: input.name.trim(),
    role: input.role.trim(),
    department: input.department.trim() || "General",
    photoUrl: input.photoUrl.trim(),
    biography: input.biography.trim(),
    responsibilities: input.responsibilities
      .map((r) => r.trim())
      .filter(Boolean),
    createdAt: now,
    updatedAt: now,
  };

  const updated = [newMember, ...staffList];
  await saveAllStaff(updated);
  return newMember;
}

export async function updateStaff(
  id: string,
  input: Partial<StaffInput>
): Promise<StaffMember | null> {
  const staffList = await getAllStaff();
  const idx = staffList.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  const existing = staffList[idx];
  const updatedMember: StaffMember = {
    ...existing,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    role: input.role !== undefined ? input.role.trim() : existing.role,
    department:
      input.department !== undefined
        ? input.department.trim() || "General"
        : existing.department,
    photoUrl:
      input.photoUrl !== undefined ? input.photoUrl.trim() : existing.photoUrl,
    biography:
      input.biography !== undefined
        ? input.biography.trim()
        : existing.biography,
    responsibilities:
      input.responsibilities !== undefined
        ? input.responsibilities.map((r) => r.trim()).filter(Boolean)
        : existing.responsibilities,
    updatedAt: new Date().toISOString(),
  };

  staffList[idx] = updatedMember;
  await saveAllStaff(staffList);
  return updatedMember;
}

export async function deleteStaff(id: string): Promise<boolean> {
  const staffList = await getAllStaff();
  const filtered = staffList.filter((s) => s.id !== id);
  if (filtered.length === staffList.length) return false;
  await saveAllStaff(filtered);
  return true;
}
