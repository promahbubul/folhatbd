"use client";

import { BadgePercent, ChartNoAxesColumn, CircleHelp, CircleUser, ClipboardList, CreditCard, ExternalLink, FileText, History, Images, LayoutDashboard, LogOut, Mail, MapPin, Megaphone, NotebookPen, Package, PackageX, ReceiptText, PanelTop, PhoneMissed, Settings, ShoppingBasket, Star, Tags, TrendingUp, Truck, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { LogoMark } from "@/components/shop/logo";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/api";

const ALL = ["owner", "manager", "rider"];
const OFFICE = ["owner", "manager"];
const OWNER = ["owner"];
// [শিরোনাম, [[লিংক, নাম, আইকন, কারা দেখে]]]। আসল বাধা সার্ভারে, এখানে শুধু মেনু লুকানো।
const groups = [
  ["Sales", [
    ["/admin", "Dashboard", LayoutDashboard, OFFICE],
    ["/admin/orders", "Orders", ShoppingBasket, OFFICE],
    ["/admin/deliveries", "Deliveries", Truck, ALL],
    ["/admin/custom-orders", "Custom orders", NotebookPen, OFFICE],
    ["/admin/leads", "Unfinished orders", PhoneMissed, OFFICE],
    ["/admin/messages", "Messages", Mail, OFFICE],
    ["/admin/reviews", "Reviews", Star, OFFICE],
  ]],
  ["Marketing", [
    ["/admin/landings", "Ad pages", PanelTop, OWNER],
    ["/admin/ads", "Ad results", Megaphone, OWNER],
    ["/admin/coupons", "Coupons", BadgePercent, OWNER],
  ]],
  ["Stock", [
    ["/admin/buying", "Buying list", ClipboardList, OFFICE],
    ["/admin/purchases", "Purchases", ReceiptText, OWNER],
    ["/admin/wastes", "Wastage", PackageX, OFFICE],
    ["/admin/prices", "Daily rates", TrendingUp, OWNER],
    ["/admin/products", "Fruits", Package, OWNER],
    ["/admin/categories", "Categories", Tags, OWNER],
  ]],
  ["Money", [
    ["/admin/report", "Profit report", ChartNoAxesColumn, OWNER],
    ["/admin/expenses", "Expenses", Wallet, OWNER],
  ]],
  ["Website", [
    ["/admin/banners", "Banners", Images, OWNER],
    ["/admin/pages", "Pages", FileText, OWNER],
    ["/admin/faqs", "FAQ", CircleHelp, OWNER],
    ["/admin/areas", "Delivery areas", MapPin, OWNER],
    ["/admin/payment-methods", "Payment accounts", CreditCard, OWNER],
    ["/admin/settings", "Settings", Settings, OWNER],
  ]],
  ["Team", [
    ["/admin/staff", "Staff", Users, OWNER],
    ["/admin/activity", "Activity", History, OWNER],
    ["/admin/account", "My account", CircleUser, ALL],
  ]],
];
const links = groups.flatMap(([, items]) => items);

function Nav({ role }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return groups.map(([title, items]) => {
    const visible = items.filter(([, , , roles]) => roles.includes(role));
    if (!visible.length) return null;
    return (
      <SidebarGroup key={title} className="py-1">
        <SidebarGroupLabel className="text-[0.7rem] font-semibold tracking-wider text-sidebar-foreground/55 uppercase">{title}</SidebarGroupLabel>
        <SidebarMenu>
          {visible.map(([href, label, Icon]) => (
            <SidebarMenuItem key={href}>
              <SidebarMenuButton className="h-9 text-[0.95rem] data-active:bg-sidebar-primary data-active:font-semibold data-active:text-sidebar-primary-foreground data-active:shadow-xs" isActive={pathname === href} render={<Link href={href} onClick={() => setOpenMobile(false)} />}>
                <Icon /> <span>{label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
    );
  });
}

export default function PanelLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending, error } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session && !error) router.replace("/admin/login");
  }, [isPending, session, error, router]);

  const role = session?.user.role;
  const link = links.find(([href]) => href === pathname);
  const allowed = !link || link[3].includes(role);
  useEffect(() => {
    if (role && !allowed) router.replace("/admin/deliveries"); // ডেলিভারি ম্যানের প্রথম পেজ
  }, [role, allowed, router]);

  if (!session || !allowed)
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        {error ? <p className="text-destructive">Can&apos;t reach the server. Refresh the page.</p> : <Spinner className="size-6" />}
      </div>
    );

  return (
    <SidebarProvider>
      <Sidebar className="print:hidden">
        <SidebarHeader className="flex-row items-center gap-2 border-b border-sidebar-border px-4 py-4"><LogoMark className="size-8" /><span className="text-lg font-bold text-sidebar-accent-foreground">Folhat BD</span><span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold capitalize text-sidebar-accent-foreground">{role}</span></SidebarHeader>
        <SidebarContent className="gap-0"><Nav role={role} /></SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border">
          <SidebarMenu>
            <SidebarMenuItem><SidebarMenuButton render={<Link href="/" target="_blank" />}><ExternalLink /> <span>View site</span></SidebarMenuButton></SidebarMenuItem>
            <SidebarMenuItem><SidebarMenuButton onClick={() => authClient.signOut()}><LogOut /> <span>Log out</span></SidebarMenuButton></SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card/95 px-4 shadow-xs backdrop-blur print:hidden">
          <SidebarTrigger aria-label="Menu" />
          <h1 className="text-lg font-bold">{link?.[1]}</h1>
          <span className="ml-auto hidden text-sm text-muted-foreground sm:block">{session.user.name}</span>
        </header>
        <div className="mx-auto w-full max-w-7xl flex-1 space-y-5 p-4 md:p-6 lg:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
