"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import { isActive, NAV_GROUPS } from "@/components/shell/nav-items";
import { Icon } from "@/components/ui/icon";

/** Phone menu: every page in one sheet, within thumb reach. */
export function AllPages() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="menubtn" aria-label="All pages">
          <Icon name="menu" size={24} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#101d3899] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-auto rounded-t-xl bg-white pb-[env(safe-area-inset-bottom)] text-ink duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom"
        >
          <div className="sheet-in">
            <div className="hdr">
              <Dialog.Title className="text-[20px] leading-none">All pages</Dialog.Title>
              <Dialog.Close aria-label="Close">
                <Icon name="close" size={22} />
              </Dialog.Close>
            </div>
            <div className="cols">
              {NAV_GROUPS.map((g) => (
                <div key={g.label}>
                  <h3>{g.label}</h3>
                  {g.items.map((i) => (
                    <Link
                      key={i.href}
                      href={i.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(pathname, i.href) ? "page" : undefined}
                    >
                      {i.label}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
