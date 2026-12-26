"use client";
import ChatColumn from "./ChatColumn";
import LiveAnnouncer from "./LiveAnnouncer";
import CartDock from "@/components/cart/CartDock";
import OrderPreviewModal from "@/components/cart/OrderPreviewModal";
export default function ChatShell() {
  return <><div className="h-dvh pb-16 lg:pb-0 lg:pr-[360px]"><ChatColumn /></div><CartDock /><OrderPreviewModal /><LiveAnnouncer /></>;
}
