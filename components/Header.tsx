"use client";

import { useEffect, useState } from "react";
import type { NavLink } from "@/content/types";
import { BrandMark } from "./BrandMark";
import { Icon } from "./Icon";

interface HeaderProps {
  siteName: string;
  nav: NavLink[];
  navLabel: string;
  menuOpen: string;
  menuClose: string;
}

export function Header({ siteName, nav, navLabel, menuOpen, menuClose }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <div className="container site-header__inner">
        <a href="#top" className="brand" onClick={() => setOpen(false)}>
          <BrandMark />
          <span>{siteName}</span>
        </a>

        <nav id="site-nav" className="nav" data-open={open} aria-label={navLabel}>
          {nav.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={open ? menuClose : menuOpen}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>
    </header>
  );
}
