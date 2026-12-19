import { Header } from "./Header";
import { Footer } from "./Footer";
import BackToTop from "./BackToTop";
import { useLocation } from "react-router-dom";
import { useFitHeadlines } from "../lib/fitHeadlines";
import '../App.css'
export const Layout = ({ children }) => {
  useFitHeadlines(useLocation().pathname);
  return (
    <div id="lenis-root" className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 relative">
        {children}
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
};

