import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Layout } from "../components/Layout";

const NotFound = () => (
  <Layout>
    <section className="min-h-[70vh] flex items-center pt-40 pb-20">
      <div className="container mx-auto px-6 md:px-12">
        <span className="label-editorial text-muted-foreground mb-4 block">404</span>
        <h1 className="headline-xl mb-8">Page not found</h1>
        <p className="text-lg text-muted-foreground max-w-xl mb-10">
          The page you are looking for doesn't exist or has moved.
        </p>
        <Link to="/" className="btn-editorial-filled inline-flex items-center gap-3">
          Back to home <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  </Layout>
);

export default NotFound;
