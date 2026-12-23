export const mainNav = [
  { href: "/#destinations", label: "Destinations" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/partners", label: "Universities" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;

// Footer link groups
export const footerNav = [
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/partners", label: "Partner universities" },
      { href: "/testimonials", label: "Student stories" },
      { href: "/blog", label: "Blog" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Students",
    links: [
      { href: "/eligibility", label: "Free eligibility check" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/requirements", label: "Requirements" },
      { href: "/faq", label: "FAQ" },
      { href: "/login", label: "Student login" },
    ],
  },
] as const;

export const legalNav = [
  { href: "/terms", label: "Terms and conditions" },
  { href: "/privacy", label: "Privacy policy" },
] as const;
