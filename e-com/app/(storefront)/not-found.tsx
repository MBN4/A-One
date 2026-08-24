import Link from "next/link";
import { Container } from "@/components/storefront/ui/Container";
import { Button } from "@/components/storefront/ui/Button";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="font-heading text-6xl font-bold text-accent">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
      <p className="mx-auto mt-2 max-w-md text-text-muted">
        The page or product you’re looking for doesn’t exist or may have been moved.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/">
          <Button>Back to home</Button>
        </Link>
        <Link href="/collections">
          <Button variant="outline">Browse collections</Button>
        </Link>
      </div>
    </Container>
  );
}
