import type { StaticImageData } from "next/image";
import usaPhoto from "@/assets/destinations/usa.jpg";
import canadaPhoto from "@/assets/destinations/canada.jpg";
import australiaPhoto from "@/assets/destinations/australia.jpg";
import ukPhoto from "@/assets/destinations/uk.jpg";
import germanyPhoto from "@/assets/destinations/germany.jpg";
import irelandPhoto from "@/assets/destinations/ireland.jpg";
import finlandPhoto from "@/assets/destinations/finland.jpg";

export type Destination = {
  slug: string;
  name: string;
  shortName: string;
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
    shortName: "USA",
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
    shortName: "Canada",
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
    shortName: "Australia",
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
    shortName: "UK",
    flag: "🇬🇧",
    city: "London",
    photo: { src: ukPhoto, alt: "Tower Bridge over the River Thames in London", credit: "Jack White", creditUrl: "https://unsplash.com/photos/_3UmV7sf-ZY" },
    headline: "Study in the UK",
    summary: "Shorter degrees, historic universities and a qualification recognised worldwide.",
    highlights: ["One-year master's degrees", "Universities with global reputations", "Graduate Route after your degree"],
    intakes: "Main intakes in September and January",
    visa: "Student visa",
  },
  {
    slug: "germany",
    name: "Germany",
    shortName: "Germany",
    flag: "🇩🇪",
    city: "Berlin",
    photo: { src: germanyPhoto, alt: "The Brandenburg Gate in Berlin under a clear blue sky", credit: "Athithan Vignakaran", creditUrl: "https://unsplash.com/photos/D_hcwXWXZJ0" },
    headline: "Study in Germany",
    summary: "Low or no tuition fees at most public universities, strong engineering and science, and a growing number of English-taught degrees.",
    highlights: ["Low or no tuition at most public universities", "Many master's degrees taught in English", "Time to look for work in Germany after you graduate"],
    intakes: "Main intakes in October (winter semester) and April (summer semester)",
    visa: "German student visa (national visa)",
  },
  {
    slug: "ireland",
    name: "Republic of Ireland",
    shortName: "Ireland",
    flag: "🇮🇪",
    city: "Dublin",
    photo: { src: irelandPhoto, alt: "The Ha'penny Bridge over the River Liffey in Dublin at sunset", credit: "Alessandro Santoro", creditUrl: "https://unsplash.com/photos/_qjPs_JHumM" },
    headline: "Study in Ireland",
    summary: "An English-speaking country in the EU, home to European offices of global tech and pharma companies.",
    highlights: ["Teaching in English", "One-year master's degrees", "Stay-back option to work after graduating"],
    intakes: "Main intakes in September and January",
    visa: "Irish study visa",
  },
  {
    slug: "finland",
    name: "Finland",
    shortName: "Finland",
    flag: "🇫🇮",
    city: "Helsinki",
    photo: { src: finlandPhoto, alt: "Helsinki Cathedral above the waterfront in Helsinki", credit: "Tapio Haaja", creditUrl: "https://unsplash.com/photos/bpDJvls-h-0" },
    headline: "Study in Finland",
    summary: "A world-respected education system, safe and modern cities, and scholarships offered by many universities.",
    highlights: ["Degrees taught in English", "University scholarships for international students", "Work part time while you study"],
    intakes: "Main intake in August/September, with some programmes starting in January",
    visa: "Residence permit for studies",
  },
];

export function getDestination(slug: string) {
  return destinations.find((d) => d.slug === slug);
}
