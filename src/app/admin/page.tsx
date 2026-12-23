import AdminPortal from "@/components/AdminPortal";
import { isAdminAuthenticated, isUsingDefaultPassword } from "@/lib/auth";
import { getAllStaff, getStorageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [authenticated, staff] = await Promise.all([
    isAdminAuthenticated(),
    getAllStaff(),
  ]);

  return (
    <AdminPortal
      initialAuthenticated={authenticated}
      initialStaff={staff}
      storageMode={getStorageMode()}
      usingDefaultPassword={isUsingDefaultPassword()}
    />
  );
}
