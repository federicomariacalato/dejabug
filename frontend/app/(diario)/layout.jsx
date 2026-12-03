import { Suspense } from "react";
import { BarraInAlto } from "@/components/layout/BarraInAlto";
import { BarraLaterale } from "@/components/layout/BarraLaterale";
import { FornitoreBozza } from "@/components/bug/BozzaBug";
import { SidebarProvider } from "@/components/ui/sidebar";

export default function LayoutDiario({ children }) {
  return (
    <FornitoreBozza>
      <SidebarProvider className="flex-col [--altezza-barra:3.5rem]">
        <BarraInAlto />
        <div className="flex flex-1 flex-col md:flex-row">
          <Suspense fallback={<div className="bg-sidebar md:w-(--sidebar-width) md:border-r" />}>
            <BarraLaterale />
          </Suspense>
          <main className="min-w-0 flex-1 px-6 py-8 md:px-12 md:py-10">
            <div className="mx-auto max-w-4xl">{children}</div>
          </main>
        </div>
      </SidebarProvider>
    </FornitoreBozza>
  );
}
