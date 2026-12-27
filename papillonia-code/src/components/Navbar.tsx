import { useState } from "react";
import { Menu, X, User } from "lucide-react";
import logo from "@/assets/papillonia_logo.png.asset.json";
import { Link } from "react-router-dom";
import CartSheet from "@/components/CartSheet";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  const navLinks = [
    { name: "Accueil", href: "/" },
    { name: "Collection", href: "/collection" },
    { name: "Miniatures", href: "/categorie/miniatures" },
    { name: "Porte-clés", href: "/categorie/porte-cles" },
    { name: "Cadeaux", href: "/categorie/cadeaux" },
    { name: "Contact", href: "/contact" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Mobile menu button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 text-foreground hover:text-secondary transition-colors"
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          {/* Logo */}
          <Link to="/" className="flex-1 md:flex-none text-center md:text-left">
            <img src={logo.url} alt="Papillonia by Rayna" className="h-12 md:h-16 w-auto inline-block rounded" />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                className="font-body text-sm tracking-wider uppercase text-foreground hover:text-secondary transition-colors duration-300"
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Right icons */}
          <div className="flex items-center space-x-4">
            <Link to="/auth" aria-label="Mon compte" className="p-2 text-foreground hover:text-secondary transition-colors">
              <User size={20} />
            </Link>
            <CartSheet />
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="px-4 py-4 bg-background border-t border-border">
          {navLinks.map((link, index) => (
            <Link
              key={link.name}
              to={link.href}
              onClick={() => setIsOpen(false)}
              className="block py-3 font-body text-sm tracking-wider uppercase text-foreground hover:text-secondary transition-colors animate-fade-in"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {link.name}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
