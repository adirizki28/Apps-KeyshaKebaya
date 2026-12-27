import { redirect } from "next/navigation";

export default function AdminPengaturanRedirectPage() {
  redirect("/admin/settings");
}
