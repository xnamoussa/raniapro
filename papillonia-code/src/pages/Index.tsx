import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import CategoriesSection from "@/components/CategoriesSection";
import FeaturedProducts from "@/components/FeaturedProducts";
import FeaturesSection from "@/components/FeaturesSection";
import AboutSection from "@/components/AboutSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <>
      <Helmet>
        <title>Papillonia - Céramique Miniature & Porte-clés en Céramique</title>
        <meta
          name="description"
          content="Découvrez Papillonia, votre boutique de céramiques miniatures et porte-clés en céramique en Tunisie. Livraison partout en Tunisie. Paiement à la livraison."
        />
        <meta name="keywords" content="céramique miniature, porte-clés céramique, cadeau, artisanat tunisie" />
        <link rel="canonical" href="https://papillonia.tn" />
      </Helmet>
      
      <div className="min-h-screen bg-background">
        <Navbar />
        <main>
          <HeroSection />
          <CategoriesSection />
          <FeaturedProducts />
          <FeaturesSection />
          <AboutSection />
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Index;
