import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, Phone, MapPin } from "lucide-react";
import { useLenis } from "../Lenis";
import GlassField from "./glass/GlassField";
import "./glass/glass.css";

const navigationItems = [
  { name: "Home", path: "/" },
  { name: "About", path: "/about" },
  { name: "Services", path: "/services" },
  { name: "Work", path: "/work" },
  { name: "Process", path: "/process" },
  { name: "Contact", path: "/contact" },
];

const contactInfo = [
  { icon: Mail, content: "buildcrew.co@gmail.com", href: "mailto:buildcrew.co@gmail.com", type: "email" },
  { icon: Phone, content: "+91 9328606257", href: "tel:+919328606257", type: "telephone" },
  { icon: MapPin, content: "Vadodara - Gujarat, India", type: "address" },
];

// The footer starts above its own top edge: a fade lets the last section of
// every page (light or dark) melt into it, and its glass blocks drift up into
// that fade, so the 3D scenes run on into the footer instead of stopping at a line.
export const Footer = () => {
  const currentYear = new Date().getFullYear();
  const lenis = useLenis();

  const handleNavClick = (e, path, name) => {
    if (window.location.pathname === "/" && path !== "/") {
      const target = document.querySelector(`#${name.toLowerCase()}`);
      if (target && lenis) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -80, duration: 1.2, easing: (t) => 1 - Math.pow(1 - t, 3) });
      }
    }
  };

  return (
    <footer
      className="bc-footer pointer-events-none relative isolate z-10 -mt-16 overflow-hidden pt-16 text-white md:-mt-28 md:pt-28"
      role="contentinfo"
      aria-label="Site footer"
      itemScope
      itemType="https://schema.org/Organization"
    >
      <div className="bc-footer-bg absolute inset-0 -z-20" aria-hidden="true" />
      <GlassField theme="dark" count={typeof window !== "undefined" && window.innerWidth < 768 ? 8 : 16} seed={91} />
      <div className="bc-footer-horizon absolute inset-x-0 -z-10" aria-hidden="true" />

      <div className="pointer-events-auto container relative mx-auto px-4 pb-10 pt-16 sm:px-6 lg:px-12">
        {/* Call to action */}
        <div className="mb-14 flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <h2 className="max-w-3xl text-4xl font-black uppercase leading-[0.9] tracking-tight md:text-6xl lg:text-7xl">
            <span className="bc-grad-text">Let's build</span>
            <br />
            <span className="bc-footer-stroke">something great</span>
          </h2>
          <Link
            to="/contact"
            className="glass-card-dark group flex shrink-0 items-center gap-3 rounded-full px-7 py-4 text-sm font-semibold uppercase tracking-widest transition-colors hover:bg-white hover:text-black"
          >
            Start a project
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Frosted panel */}
        <div className="glass-card-dark grid gap-10 p-8 md:grid-cols-12 md:p-12">
          <div className="md:col-span-5">
            <img src="/Logow.png" alt="BuildCrew" className="mb-6 h-auto w-20" itemProp="logo" />
            <p className="max-w-md text-base leading-relaxed text-white/70">
              We transform bold ideas into exceptional digital experiences through innovative design and cutting-edge
              technology.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-white/45">Navigation</p>
            <nav className="grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-1" aria-label="Footer navigation">
              {navigationItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  className="group flex items-center gap-2 text-white/75 transition-colors hover:text-white"
                  onClick={(e) => handleNavClick(e, item.path, item.name)}
                >
                  <span className="font-medium tracking-wide">{item.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              ))}
            </nav>
          </div>

          <div className="md:col-span-4">
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-white/45">Get in touch</p>
            <div className="flex flex-col gap-4" itemProp="address" itemScope itemType="https://schema.org/PostalAddress">
              {contactInfo.map((info) => {
                const Icon = info.icon;
                const body = (
                  <span className="group flex items-start gap-3">
                    <span className="rounded-lg border border-white/10 bg-white/5 p-2 transition-colors group-hover:bg-white/15">
                      <Icon className="h-4 w-4 text-white/60 group-hover:text-white" />
                    </span>
                    <span className="break-all pt-1 text-white/75 transition-colors group-hover:text-white">{info.content}</span>
                  </span>
                );
                return info.href ? (
                  <a key={info.type} href={info.href} itemProp={info.type} aria-label={`Contact via ${info.type}`}>
                    {body}
                  </a>
                ) : (
                  <div key={info.type} itemProp="streetAddress">
                    {body}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Wordmark */}
        <p className="bc-footer-wordmark bc-fit select-none py-8 text-center font-black uppercase leading-none" aria-hidden="true">
          BuildCrew
        </p>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 pr-16 text-sm text-white/45 md:flex-row md:items-center md:pr-20">
          <p>© {currentYear} BuildCrew Studio. All rights reserved.</p>
          <div className="flex flex-wrap gap-6">
            <Link to="/privacy" className="transition-colors hover:text-white">Privacy Policy</Link>
            <Link to="/terms" className="transition-colors hover:text-white">Terms of Service</Link>
            <Link to="/cookies" className="transition-colors hover:text-white">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
