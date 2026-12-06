import type { StaticImageData } from "next/image";
import usaPhoto from "@/assets/destinations/usa.jpg";
import canadaPhoto from "@/assets/destinations/canada.jpg";
import australiaPhoto from "@/assets/destinations/australia.jpg";
import ukPhoto from "@/assets/destinations/uk.jpg";

export type Destination = {
  slug: string;
  name: string;
  flag: string;
  city: string;
  // Free photos from Unsplash (Unsplash License: no attribution required; credit kept here for our records).
  // Replace with the client's own photos when available.
  photo: { src: StaticImageData; alt: string; credit: string; creditUrl: string };
  headline: string;
  summary: string;
  highlights: string[];
  intakes: string;
  visa: string;
};

// Draft copy. Confirm figures and intakes with the client before launch.
export const destinations: Destination[] = [
  {
    slug: "usa",
    name: "United States",
    flag: "🇺🇸",
    city: "New York",
    photo: { src: usaPhoto, alt: "The Manhattan skyline at dusk, reflected in the East River", credit: "Uran Wang", creditUrl: "https://unsplash.com/photos/5wDq-27_zKI" },
    headline: "Study in America",
    summary: "World-ranked universities, flexible majors and strong links to industry and research.",
    highlights: ["Thousands of accredited universities and colleges", "Flexible course choices in the first years", "Scholarships and assistantships for strong students"],
    intakes: "Main intakes in August/September and January",
    visa: "F-1 student visa",
  },
  {
    slug: "canada",
    name: "Canada",
    flag: "🇨🇦",
    city: "Toronto",
    photo: { src: canadaPhoto, alt: "The Toronto skyline and CN Tower at sunset, seen from Toronto Island", credit: "Devine Clayton", creditUrl: "https://unsplash.com/photos/MP6jMrXcnpE" },
    headline: "Study in Canada",
    summary: "High-quality, affordable education in a welcoming country with work options after study.",
    highlights: ["Respected universities and colleges", "Work part time while you study", "Post-graduation work options"],
    intakes: "Main intakes in September, January and May",
    visa: "Study permit",
  },
  {
    slug: "australia",
    name: "Australia",
    flag: "🇦🇺",
    city: "Sydney",
    photo: { src: australiaPhoto, alt: "Sydney Opera House and Harbour Bridge from above", credit: "Caleb Russell", creditUrl: "https://unsplash.com/photos/JmuyB_LibRo" },
    headline: "Study in Australia",
    summary: "Modern universities, a great quality of life and practical, career-focused courses.",
    highlights: ["Globally ranked universities", "Work part time while you study", "Post-study work options"],
    intakes: "Main intakes in February and July",
    visa: "Student visa (subclass 500)",
  },
  {
    slug: "uk",
    name: "United Kingdom",
    flag: "🇬🇧",
    city: "London",
    photo: { src: ukPhoto, alt: "Tower Bridge over the River Thames in London", credit: "Jack White", creditUrl: "https://unsplash.com/photos/_3UmV7sf-ZY" },
    headline: "Study in the UK",
    summary: "Shorter degrees, historic universities and a qualification recognised worldwide.",
    highlights: ["One-year master's degrees", "Universities with global reputations", "Graduate Route after your degree"],
    intakes: "Main intakes in September and January",
    visa: "Student visa",
  },
];

export function getDestination(slug: string) {
  return destinations.find((d) => d.slug === slug);
}
