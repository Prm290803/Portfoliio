import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Globe, Palette, Smartphone, Code, Plug, Cloud, Wrench } from 'lucide-react';
import { Layout } from '../../components/Layout';
import PageTransition from "../../components/PageTransition";
import { useProjects, useServices } from "../../lib/content";
import GlassHero from "../../components/glass/GlassHero";
import GlassField from "../../components/glass/GlassField";
import TiltCard from "../../components/glass/TiltCard";
import "../../components/glass/glass.css";

const serviceIcons = { Globe, Palette, Smartphone, Code, Plug, Cloud, Wrench };
import './homepage.css';
import '../../App.css';
import { Snowfall, SnowfallCanvas } from "react-snowfall";
gsap.registerPlugin(ScrollTrigger);

const fallbackServices = [
  { title: 'Web Development', number: '01' },
  { title: 'UI/UX Design', number: '02' },
  { title: 'Mobile Apps', number: '03' },
  { title: 'Custom Software', number: '04' },
];

// const projects = [
//   { title: 'Fintech Dashboard', category: 'Web Development', year: '2024',   },
//   { title: 'E-Commerce Platform', category: 'Full Stack', year: '2024',  },
//   { title: 'Health App', category: 'Mobile Development', year: '2023' },
// ];

const Home = () => {
  const heroRef = useRef(null);
  const marqueeRef = useRef(null);
  const servicesRef = useRef(null);
  const { items: allProjects } = useProjects();
  const { items: allServices } = useServices();
  const projects = allProjects.slice(0, 3);
  const services = (allServices.length ? allServices : fallbackServices)
    .slice(0, 4)
    .map((s, i) => ({ ...s, number: s.number || String(i + 1).padStart(2, '0') }));

  useEffect(() => {
    // Hero animation
    const ctx = gsap.context(() => {
      // Services scroll animation
      gsap.utils.toArray('.service-item').forEach((item) => {
        gsap.fromTo(
          item,
          { x: -100, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: item,
              start: 'top 85%',
              end: 'bottom 15%',
            },
          }
        );
      });

      // Projects scroll animation
      gsap.utils.toArray('.project-item').forEach((item) => {
        gsap.fromTo(
          item,
          { y: 80, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.2,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: item,
              start: 'top 85%',
            },
          }
        );
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <>

    <Layout>
      <PageTransition >
      <div ref={heroRef}>
        <GlassHero />

        {/* Everything below the 3D hero shares one icy backdrop with drifting glass blocks. */}
        <div className="relative isolate bg-ice">
          <GlassField seed={11} />

          {/* Marquee */}
          <section className="relative z-10 overflow-hidden border-y border-white/70 bg-white/30 py-8 backdrop-blur-sm">
            <div ref={marqueeRef} className="flex whitespace-nowrap animate-marquee">
              {[...Array(5)].map((_, i) => (
                <span key={i} className="mx-8 text-4xl font-black uppercase tracking-tight text-ice-stroke md:text-6xl">
                  {services.map((s) => s.title).join(' • ')} •
                </span>
              ))}
            </div>
          </section>

          {/* Services */}
          <section ref={servicesRef} className="relative z-10 py-28 md:py-40">
            <div className="container mx-auto px-6 md:px-12">
              <div className="mb-14 grid grid-cols-1 gap-8 md:mb-20 md:grid-cols-12">
                <div className="md:col-span-5">
                  <span className="label-editorial text-black/50">What we do</span>
                  <h2 className="headline-md mt-4">Our Services</h2>
                </div>
                <p className="body-editorial text-black/55 md:col-span-6 md:col-start-7 md:self-end">
                  We create digital experiences that merge innovation with function, built to bring your business more
                  customers.
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {services.map((service) => {
                  const Icon = serviceIcons[service.icon] || Globe;
                  return (
                    <TiltCard key={service.slug || service.number} className="service-item glass-card group overflow-hidden">
                      <Link to={service.slug ? `/services/${service.slug}` : '/services'} className="flex h-full flex-col p-7 md:p-10">
                        <div className="mb-10 flex items-start justify-between">
                          <span className="font-mono text-sm text-black/40">{service.number}</span>
                          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/80 bg-white/60 shadow-sm">
                            <Icon className="h-5 w-5 text-slate-700" />
                          </span>
                        </div>
                        <h3 className="text-2xl font-bold uppercase tracking-tight md:text-3xl">{service.title}</h3>
                        {service.description && <p className="mt-3 text-black/55">{service.description}</p>}
                        {service.features?.length > 0 && (
                          <div className="mt-6 flex flex-wrap gap-2">
                            {service.features.slice(0, 3).map((f) => (
                              <span key={f} className="rounded-full border border-white/80 bg-white/50 px-3 py-1 text-xs text-black/60">
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                        <span className="mt-auto flex items-center gap-2 pt-8 text-sm font-medium uppercase tracking-wider text-black/70">
                          Learn more
                          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
                        </span>
                      </Link>
                    </TiltCard>
                  );
                })}
              </div>

              <div className="mt-14 flex justify-center">
                <Link to="/services" className="glass-card group inline-flex items-center gap-3 rounded-full px-8 py-4 text-sm font-medium uppercase tracking-wider">
                  All services
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </section>

          {/* Selected work */}
          <section ref={heroRef} className="relative z-10 pb-28 md:pb-40">
            <div className="container mx-auto px-6 md:px-12">
              <div className="mb-14 flex flex-wrap items-end justify-between gap-6 md:mb-20">
                <div>
                  <span className="label-editorial text-black/50">Our portfolio</span>
                  <h2 className="headline-md mt-4">Selected Work</h2>
                </div>
                <Link to="/work" className="group inline-flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-black/70 hover:text-black">
                  Explore all projects
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
                </Link>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {projects.map((project, index) => {
                  const featured = index === 0;
                  return (
                    <TiltCard
                      key={project.id}
                      max={featured ? 3 : 5}
                      className={`project-item glass-card group overflow-hidden ${featured ? 'md:col-span-2' : ''}`}
                    >
                      <Link to={`/work/${project.id}`} className={`grid h-full ${featured ? 'md:grid-cols-5' : ''}`}>
                        <div className={`relative m-3 overflow-hidden rounded-2xl bg-slate-200 ${featured ? 'aspect-[16/10] md:col-span-3 md:aspect-auto md:min-h-[420px]' : 'aspect-[16/10]'}`}>
                          {project.image && (
                            <img
                              src={project.image}
                              alt={project.title}
                              loading="lazy"
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          )}
                          <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/70 px-3 py-1 text-xs font-medium uppercase tracking-wider backdrop-blur">
                            {project.category}
                          </span>
                        </div>
                        <div className={`flex flex-col p-6 md:p-8 ${featured ? 'md:col-span-2 md:justify-center' : ''}`}>
                          <span className="font-mono text-sm text-black/40">{project.year}</span>
                          <h3 className={`mt-2 font-bold tracking-tight ${featured ? 'text-2xl md:text-4xl' : 'text-xl md:text-2xl'}`}>{project.title}</h3>
                          {project.description && <p className="mt-3 line-clamp-3 text-black/55">{project.description}</p>}
                          {project.tags?.length > 0 && (
                            <div className="mt-5 flex flex-wrap gap-2">
                              {project.tags.slice(0, 3).map((tag) => (
                                <span key={tag} className="rounded-full border border-white/80 bg-white/50 px-3 py-1 text-xs text-black/60">{tag}</span>
                              ))}
                            </div>
                          )}
                          <span className="mt-6 flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-black/70">
                            View case study
                            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
                          </span>
                        </div>
                      </Link>
                    </TiltCard>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Call to action, on a dark glass field */}
        <section className="relative isolate overflow-hidden bg-[#0b0f17] text-white">
          <GlassField theme="dark" count={18} seed={3} />
          <div className="relative z-10 container mx-auto px-6 py-28 text-center md:px-12 md:py-40">
            <span className="label-editorial mb-8 block text-white/50">Ready to start?</span>
            <h2 className="headline-lg mx-auto mb-12 max-w-4xl text-white">
              Let's Build Something<br />Extraordinary Together
            </h2>
            <Link to="/contact" className="glass-card-dark group inline-flex items-center gap-3 rounded-full px-10 py-5 text-sm font-medium uppercase tracking-wider text-white hover:bg-white/10">
              Get in touch
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
            </Link>
          </div>
        </section>
      </div>
      </PageTransition>
    </Layout>
    </>
  );
};

export default Home;