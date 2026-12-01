import { redirect } from "next/navigation";
import MenuEditor from "@/components/MenuEditor";
import PanelNav from "@/components/PanelNav";
import { esPanel } from "@/lib/auth";
import { getMenu } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function MenuPanel() {
  if (!(await esPanel())) redirect("/panel/login");
  const { categorias, productos, extras } = await getMenu();
  return (
    <>
      <PanelNav />
      <main className="mx-auto max-w-3xl space-y-5 p-4 pb-20">
        <div>
          <h1 className="text-3xl font-bold text-azul">Menú</h1>
          <p className="text-tinta/70">Agregá, editá o eliminá categorías, productos, opciones, precios y extras. Se refleja al instante en la web, el chat y WhatsApp.</p>
        </div>
        <MenuEditor inicial={{ categorias, productos, extras }} />
      </main>
    </>
  );
}
