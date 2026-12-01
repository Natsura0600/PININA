import { redirect } from "next/navigation";
import LocalEditor from "@/components/LocalEditor";
import PanelNav from "@/components/PanelNav";
import { esPanel } from "@/lib/auth";
import { getNegocio, getZonas } from "@/lib/negocio";

export const dynamic = "force-dynamic";

export default async function LocalPanel() {
  if (!(await esPanel())) redirect("/panel/login");
  const [n, zonas] = await Promise.all([getNegocio(), getZonas()]);
  return (
    <>
      <PanelNav />
      <main className="mx-auto max-w-3xl space-y-5 p-4 pb-20">
        <h1 className="text-3xl font-bold text-azul">Local</h1>
        <LocalEditor inicial={n} zonas={zonas} />
      </main>
    </>
  );
}
