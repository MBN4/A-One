"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Overlay, OverlayHeader } from "./ui/Overlay";
import { Button } from "./ui/Button";
import { HeartIcon } from "./ui/icons";
import { useStore } from "./StoreProvider";

/**
 * Shown when a guest triggers an auth-gated action (e.g. wishlist). Offers a
 * link to log in with a `next` redirect back to the current page — no crash,
 * no lost context.
 */
export function LoginPromptModal() {
  const { loginPromptOpen, closeLoginPrompt } = useStore();
  const pathname = usePathname();
  const next = encodeURIComponent(pathname || "/");

  return (
    <Overlay open={loginPromptOpen} onClose={closeLoginPrompt} side="center" label="Sign in required" className="max-w-sm">
      <OverlayHeader title="Sign in" onClose={closeLoginPrompt} />
      <div className="p-6 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-bg-offwhite-alt text-accent">
          <HeartIcon width={24} height={24} />
        </div>
        <p className="mt-4 font-medium">Save your favourites</p>
        <p className="mt-1 text-sm text-text-muted">
          Log in or create an account to add items to your wishlist.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Link href={`/account/login?next=${next}`} onClick={closeLoginPrompt}>
            <Button className="w-full">Log in</Button>
          </Link>
          <Link href={`/account/register?next=${next}`} onClick={closeLoginPrompt}>
            <Button variant="outline" className="w-full">
              Create account
            </Button>
          </Link>
        </div>
      </div>
    </Overlay>
  );
}
