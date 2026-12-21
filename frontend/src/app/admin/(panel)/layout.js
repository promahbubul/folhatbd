"use client";

import { CircleHelp, ExternalLink, FileText, Images, LayoutDashboard, LogOut, Mail, NotebookPen, Package, Settings, ShoppingBasket, Tags, TrendingUp } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/api";

const links = [
  ["/admin", "Dashboard", LayoutDashboard],
  ["/admin/orders", "Orders", ShoppingBasket],
  ["/admin/custom-orders", "Custom orders", NotebookPen],
  ["/admin/messages", "Messages", Mail],
  ["/admin/prices", "Daily rates", TrendingUp],
  ["/admin/products", "Fruits", Package],
  ["/admin/categories", "Categories", Tags],
  ["/admin/banners", "Banners", Images],
  ["/admin/pages", "Pages", FileText],
  ["/admin/faqs", "FAQ", CircleHelp],
  ["/admin/settings", "Settings", Settings],
];

function Nav() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {links.map(([href, label, Icon]) => (
        <SidebarMenuItem key={href}>
          <SidebarMenuButton size="lg" className="h-10 text-base" isActive={pathname === href} render={<Link href={href} onClick={() => setOpenMobile(false)} />}>
            <Icon /> <span>{label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

export default function PanelLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending, error } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session && !error) router.replace("/admin/login");
  }, [isPending, session, error, router]);

  if (!session)
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        {error ? <p className="text-destructive">Can&apos;t reach the server. Refresh the page.</p> : <Spinner className="size-6" />}
      </div>
    );

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-4 pt-4 text-xl font-bold text-primary">Folhat BD</SidebarHeader>
        <SidebarContent><SidebarGroup><Nav /></SidebarGroup></SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem><SidebarMenuButton render={<Link href="/" target="_blank" />}><ExternalLink /> <span>View site</span></SidebarMenuButton></SidebarMenuItem>
            <SidebarMenuItem><SidebarMenuButton onClick={() => authClient.signOut()}><LogOut /> <span>Log out</span></SidebarMenuButton></SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="flex items-center gap-2 border-b px-4 py-2.5">
          <SidebarTrigger aria-label="Menu" />
          <h1 className="text-lg font-semibold">{links.find(([href]) => href === pathname)?.[1]}</h1>
        </header>
        <div className="flex-1 space-y-5 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
