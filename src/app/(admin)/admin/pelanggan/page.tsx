import { redirect } from "next/navigation";

export default function AdminPelangganRedirectPage() {
  redirect("/admin/customers");
}
