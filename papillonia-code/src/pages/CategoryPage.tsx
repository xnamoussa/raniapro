import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import { useProducts } from '@/hooks/useProducts';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { SHOP_CATEGORIES } from '@/lib/categories';


const CategoryPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: products, isLoading } = useProducts(slug);
  
  const cat = SHOP_CATEGORIES.find((c) => c.slug === slug);
  const categoryName = cat?.name ?? 'Toute la Collection';
  const categoryDescription = cat?.description ?? 'Toutes nos créations en céramique';

  return (
    <>
      <Helmet>
        <title>{categoryName} - Papillonia | Céramique Miniature</title>
        <meta name="description" content={categoryDescription} />
      </Helmet>
      
      <div className="min-h-screen bg-background">
        <Navbar />
        
        <main className="pt-24 pb-20">
          <div className="container mx-auto px-4 md:px-8">
            {/* Header */}
            <div className="text-center mb-12">
              <p className="font-body text-sm tracking-[0.3em] uppercase text-secondary mb-4">
                Collection
              </p>
              <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground mb-4">
                {categoryName}
              </h1>
              {categoryDescription && (
                <p className="font-body text-muted-foreground max-w-2xl mx-auto">
                  {categoryDescription}
                </p>
              )}
            </div>

            {/* Products grid */}
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="space-y-4">
                    <Skeleton className="h-72 w-full rounded-lg" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : products && products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <p className="text-muted-foreground font-body text-lg">
                  Aucun produit disponible pour le moment.
                </p>
                <p className="text-sm text-muted-foreground mt-2 mb-6">
                  Consultez nos autres catégories ou contactez-nous pour plus d'informations.
                </p>
                <Link to="/contact">
                  <Button variant="elegant">Nous contacter</Button>
                </Link>
              </div>
            )}
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default CategoryPage;
