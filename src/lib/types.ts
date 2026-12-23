export interface StaffMember {
  id: string;
  name: string;
  role: string;
  department: string;
  photoUrl: string;
  biography: string;
  responsibilities: string[];
  createdAt: string;
  updatedAt: string;
}

export type StaffInput = Omit<StaffMember, "id" | "createdAt" | "updatedAt">;
