import { redirect } from "next/navigation";
import { esPanel } from "@/lib/auth";
import Tablero from "@/components/Tablero";

export const dynamic = "force-dynamic";

export default async function Panel() {
  if (!(await esPanel())) redirect("/panel/login");
  return <Tablero />;
}
