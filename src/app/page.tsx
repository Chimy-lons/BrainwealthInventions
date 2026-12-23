import Footer from "@/components/Footer";
import StaffDirectory from "@/components/StaffDirectory";
import { getAllStaff } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const staff = await getAllStaff();

  return (
    <div className="flex min-h-screen flex-col">
      <StaffDirectory initialStaff={staff} />
      <Footer />
    </div>
  );
}
