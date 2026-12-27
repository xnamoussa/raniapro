import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { Skeleton } from "@/components/ui/skeleton";

const FeaturedProducts = () => {
  const { data: products, isLoading } = useProducts();
  const featured = (products ?? []).slice(0, 8);

  return (
    <section className="py-20 md:py-32 bg-muted/30">
      <div className="container mx-auto px-4 md:px-8">
        <div className="text-center mb-16">
          <p className="font-body text-sm tracking-[0.3em] uppercase text-secondary mb-4">Nouveautés</p>
          <h2 className="font-display text-4xl md:text-5xl font-semibold text-foreground">Nos Créations</h2>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-lg" />)}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <p className="text-center text-muted-foreground">Les créations arrivent bientôt ✨</p>
        )}
        <div className="text-center mt-12">
          <Link to="/collection">
            <Button variant="heroOutline" size="lg">Voir Toute la Collection</Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
