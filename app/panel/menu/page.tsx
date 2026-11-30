import { redirect } from "next/navigation";
import CartaAdmin from "@/components/CartaAdmin";
import PanelNav from "@/components/PanelNav";
import { esPanel } from "@/lib/auth";
import { getMenu } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function MenuPanel() {
  if (!(await esPanel())) redirect("/panel/login");
  const { productos, extras } = await getMenu();
  return (
    <>
      <PanelNav />
      <main className="mx-auto max-w-3xl space-y-4 p-4">
        <h1 className="text-3xl font-bold text-azul">Carta</h1>
        <p className="text-tinta/70">Marcá lo que se agotó (el agente y la web dejan de ofrecerlo al instante) y cambiá precios.</p>
        <CartaAdmin productos={productos} extras={extras} />
      </main>
    </>
  );
}
