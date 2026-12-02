import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/skeleton";

export default function SitemapLoading() {
  return (
    <div className="bb-heroless">
      <Container className="space-y-6 py-8 md:py-13 lg:py-18" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </Container>
    </div>
  );
}
