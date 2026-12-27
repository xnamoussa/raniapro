import { Instagram, Facebook, Phone, Mail, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { SHOP_CATEGORIES } from "@/lib/categories";
import logo from "@/assets/papillonia_logo.png.asset.json";

const Footer = () => {
  return (
    <footer className="bg-foreground text-primary-foreground">
      <div className="container mx-auto px-4 md:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <div>
            <img src={logo.url} alt="Papillonia by Rayna" className="h-24 w-auto mb-4 rounded" />
            <p className="font-body text-sm text-primary-foreground/70 mb-6 leading-relaxed">
              Céramiques miniatures et porte-clés faits main, pour offrir un petit morceau de magie.
            </p>
            <div className="flex gap-4">
              <a
                href="https://instagram.com/papillonia"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary-foreground/10 flex items-center justify-center hover:bg-secondary transition-colors"
              >
                <Instagram size={18} />
              </a>
              <a
                href="https://facebook.com/papillonia"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary-foreground/10 flex items-center justify-center hover:bg-secondary transition-colors"
              >
                <Facebook size={18} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display text-lg font-semibold mb-6">Liens Rapides</h4>
            <ul className="space-y-3">
              {[["Accueil","/"],["Collection","/collection"],["Mon compte","/auth"],["Contact","/contact"]].map(([label, href]) => (
                <li key={href}>
                  <Link to={href} className="font-body text-sm text-primary-foreground/70 hover:text-secondary transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-display text-lg font-semibold mb-6">Catégories</h4>
            <ul className="space-y-3">
              {SHOP_CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <Link to={`/categorie/${c.slug}`} className="font-body text-sm text-primary-foreground/70 hover:text-secondary transition-colors">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-lg font-semibold mb-6">Contact</h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Phone size={18} className="text-secondary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-body text-sm text-primary-foreground/70">Téléphone</p>
                  <a
                    href="tel:+21655991961"
                    className="font-body text-sm font-medium hover:text-secondary transition-colors"
                  >
                    +216 55 991 961
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail size={18} className="text-secondary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-body text-sm text-primary-foreground/70">Email</p>
                  <span className="font-body text-sm">contact@papillonia.tn</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin size={18} className="text-secondary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-body text-sm text-primary-foreground/70">Livraison</p>
                  <span className="font-body text-sm">Partout en Tunisie</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-8 border-t border-primary-foreground/10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="font-body text-sm text-primary-foreground/50">
              © 2026 Papillonia. Tous droits réservés.
            </p>
            <div className="flex gap-6">
              <span className="font-body text-sm text-primary-foreground/50 hover:text-secondary cursor-pointer transition-colors">
                Conditions Générales
              </span>
              <span className="font-body text-sm text-primary-foreground/50 hover:text-secondary cursor-pointer transition-colors">
                Politique de Confidentialité
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
