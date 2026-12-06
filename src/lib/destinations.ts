export type Destination = {
  slug: string;
  name: string;
  flag: string;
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
