"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Anton } from "next/font/google";
import { motion } from "motion/react";
import { ArrowRight, Mail, MapPin, Phone, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { SocialLinks } from "@/components/ui/social-links.jsx";
import { FaLinkedin } from 'react-icons/fa';
import { SiFacebook, SiGithub } from "@icons-pack/react-simple-icons";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Browse Listings", href: "/listings" },
  { label: "Categories", href: "/#categories" },
  { label: "AI Assistant", href: "/assistant" },
  { label: "Start Selling", href: "/register" },
];

const importantLinks = [
  { label: "About Us", href: "/#about" },
  { label: "Contact", href: "/contact" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

function LinkendInLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function FacebookLogo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.45 2.91h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94z" />
    </svg>
  );
}

function GithubLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const socials = [
  { label: "LinkendIn", href: "https://www.linkedin.com/in/muhshinreza6/", icon: FaLinkedin, hoverColor: "#0756a5ff"},
  { label: "Facebook", href: "https://www.facebook.com", icon: SiFacebook, hoverColor: "#1877f2" },
  { label: "GitHub", href: "https://github.com/muhshin6", icon: SiGithub, hoverColor: "#333333" },
];

const BRAND_LETTERS = "BECHEDAW".split("");

// Tall, condensed display face for the full-width footer wordmark.
const brandDisplay = Anton({ subsets: ["latin"], weight: "400", display: "swap" });

// Scroll-reveal for the footer: each parent staggers its own children.
const footerSection = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const footerItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

/**
 * Full-width BECHEDAW wordmark pinned flush to the very bottom edge.
 *
 * A zero-size baseline probe is measured against the wrapper so the
 * negative bottom margin always lands the container edge exactly on the
 * text baseline — zero gap regardless of which font metrics the browser
 * uses (Anton or the fallback while the webfont swaps in).
 */
function BrandWordmark() {
  const wrapRef = useRef(null);
  const textRef = useRef(null);
  const strutRef = useRef(null);
  const [offset, setOffset] = useState(0);

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    const text = textRef.current;
    const strut = strutRef.current;
    if (!wrap || !text || !strut) return;

    // Measure with no margin applied, then restore — keeps the math stable.
    const previous = text.style.marginBottom;
    text.style.marginBottom = "0px";
    const delta = strut.getBoundingClientRect().bottom - wrap.getBoundingClientRect().bottom;
    text.style.marginBottom = previous;

    const next = Math.round(delta * 10) / 10;
    setOffset((current) => (Math.abs(current - next) < 0.5 ? current : next));
  }, []);

  useLayoutEffect(() => {
    measure();
    // Re-measure once the webfont swaps in and whenever the box resizes
    // (vw-based font size changes the baseline offset in px).
    document.fonts?.ready.then(measure).catch(() => {});
    const observer = new ResizeObserver(measure);
    if (wrapRef.current) observer.observe(wrapRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  return (
    <div ref={wrapRef} className="overflow-hidden px-2 pt-4 sm:px-3">
      <motion.p
        ref={textRef}
        aria-label="BECHEDAW"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
        }}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        style={{ marginBottom: offset ? `${offset}px` : undefined }}
        className={`${brandDisplay.className} block whitespace-nowrap text-center text-[20vw]  leading-[1] text-brand-blue-primary/40 [text-shadow:0_0_0.06em_rgba(255,106,43,0.4)]`}
      >
        {BRAND_LETTERS.map((letter, index) => (
          <motion.span
            key={`${letter}-${index}`}
            aria-hidden="true"
            variants={{
              hidden: { y: "108%", opacity: 0 },
              show: {
                y: 0,
                opacity: 1,
                transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
              },
            }}
            whileHover={{
              y: -12,
              scale: 1.08,
              transition: { type: "spring", stiffness: 420, damping: 15 },
            }}
            className={`inline-block cursor-default transition-[color,text-shadow] duration-300 ${
              index < BRAND_LETTERS.length - 1 ? "mr-[-0.04em]" : ""
            } hover:text-brand-cream hover:[text-shadow:0_0_0.1em_rgba(255,106,43,0.85)]`}
          >
            {letter}
          </motion.span>
        ))}
        {/* Baseline probe: its bottom edge sits exactly on the text baseline. */}
        <span ref={strutRef} aria-hidden="true" className="inline-block h-0 w-0" />
      </motion.p>
    </div>
  );
}

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-footer-bg text-footer-body">
      <div className="border-b border-footer-border">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={footerSection}
          className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8"
        >
          <motion.div variants={footerItem} className="max-w-md space-y-1.5">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-footer-muted uppercase">
              Newsletter
            </p>
            <h2 className="text-xl font-bold tracking-tight text-footer-heading sm:text-2xl">
              Good finds, straight to your inbox
            </h2>
            <p className="text-sm text-footer-body">
              Get fresh community listings and selling tips, delivered occasionally.
            </p>
          </motion.div>

          <motion.form
            variants={footerItem}
            onSubmit={(event) => event.preventDefault()}
            className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
          >
            <label htmlFor="footer-newsletter-email" className="sr-only">
              Email address
            </label>
            <Input
              id="footer-newsletter-email"
              type="email"
              required
              placeholder="Enter your email address"
              className="h-11 flex-1 rounded-xl border-footer-border/50 bg-footer-body/10 text-footer-body placeholder:text-footer-muted focus-visible:border-footer-hover focus-visible:ring-footer-hover/30"
            />
            <Button
              type="submit"
              className="h-11 shrink-0 rounded-xl bg-footer-body px-5 text-footer-bg hover:bg-footer-heading"
            >
              Subscribe <ArrowRight className="size-4" />
            </Button>
          </motion.form>
        </motion.div>
      </div>

      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
        variants={footerSection}
        className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8"
      >
        <motion.div variants={footerItem} className="space-y-5 sm:col-span-2 lg:col-span-4">
          <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-footer-heading">
            <ShoppingBag className="size-7 stroke-[2.25] text-brand-orange" /> <p className="text-brand-orange">BECHEDAW.com</p>
          </Link>
          <p className="max-w-xs text-sm leading-6 text-footer-body">
            A community marketplace for buying and selling pre-loved items, giving good things a
            second life.
          </p>
          <SocialLinks items={socials} />
        </motion.div>

        <motion.div variants={footerItem} className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-brand-orange">Quick navigation</h3>
          <ul className="mt-4 space-y-2.5">
            {quickLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-sm text-footer-body transition-colors hover:text-footer-hover"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div variants={footerItem} className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-brand-orange">Important pages</h3>
          <ul className="mt-4 space-y-2.5">
            {importantLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-sm text-footer-body transition-colors hover:text-footer-hover"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div variants={footerItem} className="sm:col-span-2 lg:col-span-4">
          <h3 className="text-sm font-semibold text-brand-orange">Contact us</h3>
          <ul className="mt-4 space-y-3 text-sm text-footer-body">
            <li className="flex items-center gap-2.5">
              <Mail className="size-4 shrink-0 text-footer-muted" />
              <a href="mailto:contact@bechedaw.com" className="transition-colors hover:text-footer-hover">
                contact@bechedaw.com
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 shrink-0 text-footer-muted" />
              <a href="tel:+8801700000000" className="transition-colors hover:text-footer-hover">
                +880 1700-000000
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin className="size-4 shrink-0 text-footer-muted" />
              <span>Rajshahi, Dhaka, Bangladesh</span>
            </li>
          </ul>
        </motion.div>
      </motion.div>

      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.5 }}
        variants={footerItem}
        className="border-t border-footer-border px-4 pt-5 text-xs text-footer-muted sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} Bechedaw.com. All rights reserved.</p>
          <p>Made for our community, by our community.</p>
        </div>
      </motion.div>

      <BrandWordmark />
    </footer>
  );
}