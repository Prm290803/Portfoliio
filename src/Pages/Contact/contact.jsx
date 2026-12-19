import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Mail, Phone, MapPin } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { useToast } from '../../components/hooks/use-toast';
import emailjs from "@emailjs/browser";

// EmailJS IDs are public by design (they ship in the browser). Set them in
// Vercel → Settings → Environment Variables to change them without a code edit.
const EMAILJS = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || "service_78lckuk",
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "template_g13x16d",
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "IuK_7Oz_0wu6Pf9KJ",
};
import { submitInquiry, useServices } from '../../lib/content';
import PageTransition from "../../components/PageTransition";
import GlassField from "../../components/glass/GlassField";
import TiltCard from "../../components/glass/TiltCard";
import "../../components/glass/glass.css";


gsap.registerPlugin(ScrollTrigger);

const budgetOptions = ['Under ₹25,000', '₹25,000 – ₹75,000', '₹75,000 – ₹2,00,000', 'Above ₹2,00,000', 'Not sure yet'];

const Contact = () => {
  const containerRef = useRef(null);
    const heroRef = useRef(null);
    const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const emptyForm = {
    name: '',
    email: '',
    phone: '',
    company: '',
    service: '',
    budget: '',
    message: '',
    website: '', // honeypot: real people never see or fill this
  };
  const [formData, setFormData] = useState(emptyForm);
  const { items: services } = useServices();

 useEffect(() => {
    // Hero animation
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-title span',
        { y: 200, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.1, duration: 1.2, ease: 'power4.out', delay: 0.3 }
      );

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
            duration: 1,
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

  useEffect(() => {
    const ctx = gsap.context(() => {
     

      gsap.fromTo(
        '.contact-form > *',
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.8,
          ease: 'power3.out',
          delay: 0.6,
        }
      );

      gsap.fromTo(
        '.contact-info > *',
        { x: 50, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.8,
          ease: 'power3.out',
          delay: 0.8,
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  

 const handleSubmit = async (e) => {
  e.preventDefault();
  if (loading) return;

  // Bots fill every field, including the hidden one.
  if (formData.website) {
    setFormData(emptyForm);
    return;
  }

  setLoading(true);
  const { website: _honeypot, ...fields } = formData;

  // Email the team (EmailJS) and save the inquiry for the dashboard at the
  // same time. The message counts as sent if either one works.
  const [mail, saved] = await Promise.allSettled([
    emailjs.send(EMAILJS.serviceId, EMAILJS.templateId, fields, EMAILJS.publicKey),
    submitInquiry(fields),
  ]);
  setLoading(false);

  const savedOk = saved.status === "fulfilled" && saved.value.saved;
  if (mail.status === "fulfilled" || savedOk) {
    toast({
      title: "Message sent",
      description: "We'll get back to you within 24 hours.",
    });
    setFormData(emptyForm);
  } else {
    console.error("Contact form failed", mail.reason, saved.reason);
    toast({
      title: "Failed to send message",
      description: "Please try again, or email us at buildcrew.co@gmail.com.",
      variant: "destructive",
    });
  }
};

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <Layout>
      <PageTransition>
      <div className="relative isolate bg-ice">
        <GlassField seed={51} />
        {/* Hero */}
        <section className="min-h-[50vh] flex items-end pb-20 pt-40" ref={heroRef}>
          <div className="container mx-auto px-6 md:px-12">
            <span className="label-editorial text-muted-foreground mb-4 block">Contact Us</span>
             <div className="hero-title overflow-hidden top-100 md:top-30 lg:top-1/2">
            <h1 className="headline-xl">
                <span className="block overflow-hidden">
                <span className="block">
                    {'Let`s'.split('').map((char, index) => (
                    <span key={`shaping-${index}`} className="inline-block">
                        {char === ' ' ? '\u00A0' : char}
                    </span>
                    ))}
                </span>
                </span>
                <span className="block overflow-hidden">
                <span className="block">
                    {'Work'.split('').map((char, index) => (
                    <span key={`shaping-${index}`} className="inline-block">
                        {char === ' ' ? '\u00A0' : char}
                    </span>
                    ))}
                </span>
                </span>
               
                <span className="block overflow-hidden">
                <span className="block">
                    {'Together'.split('').map((char, index) => (
                    <span key={`experiences-${index}`} className="inline-block">
                        {char === ' ' ? '\u00A0' : char}
                    </span>
                    ))}
                </span>
                </span>
            </h1>
            </div>
          </div>
        </section>

        {/* Contact Form & Info */}
        <section className="py-20 md:py-32" ref={containerRef}>
          <div className="container mx-auto px-6 md:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 md:gap-20">
              {/* Form */}
              <div className="lg:col-span-7 glass-card p-6 sm:p-10">
                <form onSubmit={handleSubmit} className="contact-form space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <label className="label-editorial text-muted-foreground mb-3 block">Name *</label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        className="w-full bg-transparent border-b border-foreground/20 py-4 text-lg focus:border-foreground outline-none transition-colors duration-300"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className="label-editorial text-muted-foreground mb-3 block">Email *</label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="w-full bg-transparent border-b border-foreground/20 py-4 text-lg focus:border-foreground outline-none transition-colors duration-300"
                        placeholder="john@company.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <label className="label-editorial text-muted-foreground mb-3 block">Company</label>
                      <input
                        type="text"
                        name="company"
                        value={formData.company}
                        onChange={handleChange}
                        className="w-full bg-transparent border-b border-foreground/20 py-4 text-lg focus:border-foreground outline-none transition-colors duration-300"
                        placeholder="Company Inc."
                      />
                    </div>
                    <div>
                      <label className="label-editorial text-muted-foreground mb-3 block">Phone</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        autoComplete="tel"
                        className="w-full bg-transparent border-b border-foreground/20 py-4 text-lg focus:border-foreground outline-none transition-colors duration-300"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <label className="label-editorial text-muted-foreground mb-3 block">Service</label>
                      <select
                        name="service"
                        value={formData.service}
                        onChange={handleChange}
                        className="w-full bg-transparent border-b border-foreground/20 py-4 text-lg focus:border-foreground outline-none transition-colors duration-300"
                      >
                        <option value="">Select…</option>
                        {services.map((s) => (
                          <option key={s.slug || s.id} value={s.title}>{s.title}</option>
                        ))}
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="label-editorial text-muted-foreground mb-3 block">Budget</label>
                      <select
                        name="budget"
                        value={formData.budget}
                        onChange={handleChange}
                        className="w-full bg-transparent border-b border-foreground/20 py-4 text-lg focus:border-foreground outline-none transition-colors duration-300"
                      >
                        <option value="">Select…</option>
                        {budgetOptions.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Honeypot: hidden from people, catches spam bots */}
                  <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                    <label>
                      Website
                      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={formData.website} onChange={handleChange} />
                    </label>
                  </div>

                  <div>
                    <label className="label-editorial text-muted-foreground mb-3 block">Project Details *</label>
                    <textarea
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      required
                      rows={5}
                      className="w-full bg-transparent border-b border-foreground/20 py-4 text-lg focus:border-foreground outline-none transition-colors duration-300 resize-none"
                      placeholder="Tell us about your project..."
                    />
                  </div>
                    <button
                    type="submit"
                    disabled={loading}
                    className="group inline-flex items-center gap-3 rounded-full bg-black px-8 py-4 text-sm font-medium uppercase tracking-wider text-white transition-colors hover:bg-black/80 disabled:opacity-50"
                    >
                    {loading ? "Sending..." : "Send Message"}
                    <ArrowUpRight className="w-4 h-4 group-hover:-translate-y-1 group-hover:translate-x-1 duration-300 " />
                  </button>
                </form>
              </div>

              {/* Contact Info */}
              <div className="lg:col-span-5 lg:col-start-8 contact-info space-y-4">
                <TiltCard className="glass-card p-8">
                <div className="space-y-10">
                  <div>
                    <span className="label-editorial text-muted-foreground mb-4 block">Email</span>
                    <a href="mailto:buildcrew.co@gmail.com" className="text-xl md:text-2xl font-medium hover:text-muted-foreground transition-colors flex items-center gap-3">
                      <Mail className="w-5 h-5" />
                      buildcrew.co@gmail.com
                    </a>
                  </div>

                  <div>
                    <span className="label-editorial text-muted-foreground mb-4 block">Phone</span>
                    <a href="tel:+919328606257" className="text-xl md:text-2xl font-medium hover:text-muted-foreground transition-colors flex items-center gap-3">
                      <Phone className="w-5 h-5" />
                      +91 9328606257
                    </a>
                  </div>

                  <div>
                    <span className="label-editorial text-muted-foreground mb-4 block">Based in</span>
                    <p className="text-xl md:text-2xl font-medium">Vadodara, Gujarat, India</p>
                    <p className="mt-2 text-sm text-black/50">Working with businesses across India and abroad.</p>
                  </div>
                </div>
                </TiltCard>
                <div className="glass-card p-8">
                  <span className="label-editorial text-muted-foreground mb-3 block">What happens next</span>
                  <ol className="space-y-3 text-black/70">
                    <li><span className="mr-3 font-mono text-xs text-black/40">01</span>We reply within 24 hours.</li>
                    <li><span className="mr-3 font-mono text-xs text-black/40">02</span>A short call to understand your goals.</li>
                    <li><span className="mr-3 font-mono text-xs text-black/40">03</span>A clear proposal with timeline and cost.</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Map placeholder */}
        {/* <section className="h-[50vh] bg-secondary relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="label-editorial text-muted-foreground">Interactive Map</span>
          </div>
        </section> */}
      </div>
      </PageTransition>
    </Layout>
  );
};

export default Contact;