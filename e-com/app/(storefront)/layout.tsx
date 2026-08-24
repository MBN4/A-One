import { Toaster } from "sonner";
import { StoreProvider } from "@/components/storefront/StoreProvider";
import { CartProvider } from "@/components/storefront/lib/cart-context";
import { CompareProvider } from "@/components/storefront/lib/compare-context";
import { AnnouncementBar } from "@/components/storefront/AnnouncementBar";
import { Header } from "@/components/storefront/Header";
import { MegaMenu } from "@/components/storefront/MegaMenu";
import { Footer } from "@/components/storefront/Footer";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { QuickViewModal } from "@/components/storefront/QuickViewModal";
import { CompareDrawer } from "@/components/storefront/CompareDrawer";
import { LoginPromptModal } from "@/components/storefront/LoginPromptModal";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <CartProvider>
        <CompareProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-button-dark focus:px-4 focus:py-2 focus:text-sm focus:text-white"
          >
            Skip to content
          </a>
          <div className="flex min-h-screen flex-col bg-bg-offwhite">
            <AnnouncementBar />
            <Header />
            <MegaMenu />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
          </div>

          {/* Global overlays */}
          <CartDrawer />
          <QuickViewModal />
          <CompareDrawer />
          <LoginPromptModal />
          <Toaster position="bottom-right" richColors closeButton />
        </CompareProvider>
      </CartProvider>
    </StoreProvider>
  );
}
