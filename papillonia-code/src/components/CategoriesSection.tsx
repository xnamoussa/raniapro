import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SHOP_CATEGORIES } from "@/lib/categories";

const CategoriesSection = () => (
  <section id="collection" className="py-20 md:py-32 bg-background">
    <div className="container mx-auto px-4 md:px-8">
      <div className="text-center mb-16">
        <p className="font-body text-sm tracking-[0.3em] uppercase text-secondary mb-4">Nos Catégories</p>
        <h2 className="font-display text-4xl md:text-5xl font-semibold text-foreground">Explorez Notre Univers</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
        {SHOP_CATEGORIES.map((category) => (
          <Link
            key={category.slug}
            to={`/categorie/${category.slug}`}
            className="group relative overflow-hidden bg-card rounded-lg shadow-soft hover:shadow-elegant transition-all duration-500"
          >
            <div className="relative h-80 overflow-hidden">
              <img src={category.image} alt={category.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-background via-background/95 to-transparent">
              <div className="flex items-end justify-between">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-foreground mb-1">{category.name}</h3>
                  <p className="font-body text-sm text-muted-foreground">{category.description}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                  <ArrowRight size={18} className="text-foreground" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  </section>
);

export default CategoriesSection;
