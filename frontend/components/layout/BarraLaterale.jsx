"use client";

import { RiAddLine, RiBarChartHorizontalLine, RiListUnordered, RiLogoutBoxRLine } from "@remixicon/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { richiesta } from "@/lib/richiesta";

const VOCI = [
  { indirizzo: "/", etichetta: "I miei bug", Icona: RiListUnordered },
  { indirizzo: "/bug/nuovo", etichetta: "Nuovo bug", Icona: RiAddLine },
  { indirizzo: "/statistiche", etichetta: "Statistiche", Icona: RiBarChartHorizontalLine },
];

export function BarraLaterale() {
  const percorso = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const io = useQuery({ queryKey: ["io"], queryFn: () => richiesta("/utenti/io") });
  const bug = useQuery({ queryKey: ["bug"], queryFn: () => richiesta("/bug") });
  const esci = useMutation({
    mutationFn: () => richiesta("/esci", { metodo: "POST" }),
    onSuccess: () => {
      queryClient.clear();
      router.replace("/accesso");
    },
  });

  return (
    <Sidebar collapsible="none" className="w-full border-b md:sticky md:top-(--altezza-barra) md:h-[calc(100svh-var(--altezza-barra))] md:w-(--sidebar-width) md:border-r md:border-b-0">
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {VOCI.map(({ indirizzo, etichetta, Icona }) => (
              <SidebarMenuItem key={indirizzo}>
                <SidebarMenuButton
                  isActive={percorso === indirizzo}
                  render={<Link href={indirizzo} />}
                >
                  <Icona />
                  <span>{etichetta}</span>
                </SidebarMenuButton>
                {indirizzo === "/" && bug.data && <SidebarMenuBadge>{bug.data.length}</SidebarMenuBadge>}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              isActive={percorso === "/account"}
              render={<Link href="/account" />}
            >
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-medium">{io.data?.nome ?? "…"}</span>
                <span className="truncate text-muted-foreground">{io.data?.email}</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => esci.mutate()} disabled={esci.isPending}>
              <RiLogoutBoxRLine />
              <span>Esci</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
