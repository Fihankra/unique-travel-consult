// Frequently asked questions. Answers avoid exact fees, visa costs and work-hour limits
// because governments change them often; we confirm current figures with each student.
export type Faq = { q: string; a: string[] };
export type FaqGroup = { id: string; title: string; items: Faq[] };

export const faqGroups: FaqGroup[] = [
  {
    id: "working-with-us",
    title: "Working with us",
    items: [
      {
        q: "How can Unique Travel Consult help me?",
        a: [
          "We guide you from your first question to the day you fly. We help you choose a country and course, shortlist universities that match your grades and budget, prepare and submit your applications, follow up on offers, and get your student visa ready.",
          "You deal with one team throughout, on WhatsApp, phone or email.",
        ],
      },
      {
        q: "Do you fill in the university applications for me?",
        a: [
          "Yes. You complete one application with us and upload your documents. We prepare and submit the applications to each university, track them, and tell you as soon as a decision comes back.",
        ],
      },
      {
        q: "How much do your services cost?",
        a: [
          "The eligibility check and your first consultation are free. If you decide to go ahead, we charge a one-off application service fee, which you will see clearly before you pay.",
          "University tuition, application fees charged by some universities, visa fees and travel costs are paid separately, and we will explain each one before you commit.",
        ],
      },
      {
        q: "Can you guarantee me an admission or a visa?",
        a: [
          "No honest agent can. Universities make admission decisions and governments make visa decisions. What we do is match you with universities where you have a strong chance, make sure every document is complete and accurate, and prepare you for each step, which greatly improves your chances.",
        ],
      },
      {
        q: "Can I apply to more than one country?",
        a: [
          "Yes. Many students compare two or three destinations. Our eligibility check lets you pick up to three countries, or choose “open to suggestions” and we will recommend the best fit.",
        ],
      },
      {
        q: "Where are you based?",
        a: ["Our team works from the United Kingdom and Ghana, and we support students wherever they are applying from. Most of our work is done online, on WhatsApp and by phone."],
      },
    ],
  },
  {
    id: "admissions",
    title: "Admissions and entry requirements",
    items: [
      {
        q: "What do I need to study abroad?",
        a: [
          "Most universities ask for your academic certificates and transcripts, a valid passport, a personal statement, a CV and one or two recommendation letters. Some courses also ask for an English test, a portfolio or work experience.",
          "See our requirements page for the full list, and we will tell you exactly what your chosen universities need.",
        ],
      },
      {
        q: "Can I get a master's with a second class lower (2:2) or a third class degree?",
        a: [
          "Often, yes. Many universities accept a second class lower for taught master's courses, and some consider third class or pass degrees, especially with relevant work experience. A pre-master's programme is another route if you do not meet the entry grade yet.",
        ],
      },
      {
        q: "I have a gap in my studies. Can I still apply?",
        a: [
          "Yes. Study gaps are common, particularly for students who have been working. What matters is that you can explain the gap clearly, for example with work experience, family reasons or further training. We help you present it in your application and visa interview.",
        ],
      },
      {
        q: "What is a foundation year or pre-master's?",
        a: [
          "A foundation year is a one-year preparation course that leads into a bachelor's degree. A pre-master's does the same for a master's degree. Both suit students whose grades or English do not yet meet direct entry, and many universities guarantee progression if you pass.",
        ],
      },
      {
        q: "What is a top-up degree?",
        a: [
          "A top-up is the final year of a bachelor's degree. If you hold an HND or a similar diploma, you can often “top up” to a full bachelor's degree in about one year instead of starting from the beginning.",
        ],
      },
      {
        q: "What is the difference between a conditional and an unconditional offer?",
        a: [
          "A conditional offer means the university will accept you once you meet certain conditions, such as sending your final results, an English test score or a missing document. An unconditional offer means you have met every academic requirement.",
          "Some conditions, such as paying a deposit, may still apply before the university issues the documents you need for your visa.",
        ],
      },
      {
        q: "When are the intakes, and how early should I apply?",
        a: [
          "The main intake in most countries is September (autumn). Many universities in the UK, USA, Canada and Australia also have January or February intakes, and some offer May. Germany and Finland mostly admit students for the autumn semester, with some spring options.",
          "Start six to twelve months before you want to begin. Popular courses, scholarships and visa appointments fill up early.",
        ],
      },
      {
        q: "How do I write a good personal statement?",
        a: [
          "Explain why you want this course, why this country and university, what you have done that prepares you, and what you plan to do afterwards. Be specific and honest, and write it yourself. We review your draft and suggest improvements.",
        ],
      },
      {
        q: "Who should write my recommendation letters?",
        a: [
          "Ideally one lecturer who taught you and, if you have worked, one current or past employer. The letters should be on official letterhead, signed, and describe your abilities in their own words.",
        ],
      },
    ],
  },
  {
    id: "english",
    title: "English language tests",
    items: [
      {
        q: "Do I need IELTS to study abroad?",
        a: [
          "Not always. Some universities accept a good WASSCE English grade, or a degree taught in English, as proof of your English. Others ask for IELTS, TOEFL, PTE Academic or the Duolingo English Test. The visa rules in some countries also set their own English requirement.",
          "Tell us your results and we will check which universities accept you without a test.",
        ],
      },
      {
        q: "My English score is below the requirement. What can I do?",
        a: [
          "Many universities offer pre-sessional English courses that you take before your degree starts. If you pass, you progress straight onto your course without retaking the test. You can also retake the test, and we can recommend universities with lower entry scores.",
        ],
      },
      {
        q: "Do I need to speak German or Finnish?",
        a: [
          "Not for courses taught in English, and both Germany and Finland offer many English-taught degrees, especially at master's level. Learning some of the local language is still useful for daily life and part-time work.",
        ],
      },
    ],
  },
  {
    id: "money",
    title: "Costs, scholarships and funding",
    items: [
      {
        q: "How much does it cost to study abroad?",
        a: [
          "It depends on the country, the university, the course and the city you live in. Some public universities in Germany charge little or no tuition, while private universities and courses such as medicine cost much more. Living costs also vary a lot between cities.",
          "Our eligibility check asks for your budget so we only recommend universities you can afford.",
        ],
      },
      {
        q: "Are there scholarships for international students?",
        a: [
          "Yes. Many universities offer automatic or merit-based scholarships and tuition discounts for international students, and some governments run their own schemes. Most are partial rather than full. Tell us if you need one and we will include universities that offer them.",
        ],
      },
      {
        q: "What is proof of funds?",
        a: [
          "Most student visas ask you to show that you can pay your tuition and living costs, usually with recent bank statements. Each country sets its own rules on how much, whose account it can be in and how long it must be held. Germany, for example, usually asks students to open a blocked account.",
          "We will tell you the current rules for your destination before you apply for the visa.",
        ],
      },
      {
        q: "Do I need to pay a tuition deposit?",
        a: [
          "Many universities ask for a deposit after you accept an offer, before they issue your visa documents. The amount varies by university and is taken off your tuition fees.",
        ],
      },
      {
        q: "Will I get my tuition back if my visa is refused?",
        a: [
          "Most universities refund tuition fees and deposits if your visa is refused, sometimes minus an administration charge, as long as you send the refusal letter. Each university sets its own refund policy, and we check it with you before you pay.",
        ],
      },
    ],
  },
  {
    id: "visas",
    title: "Student visas",
    items: [
      {
        q: "What document do I need from the university for my visa?",
        a: [
          "Each country uses its own document. The UK uses a Confirmation of Acceptance for Studies (CAS), the USA an I-20, Australia a Confirmation of Enrolment (CoE), and Canada, Ireland, Germany and Finland a letter of acceptance or admission letter. The university issues it once you have met your offer conditions.",
        ],
      },
      {
        q: "How long does a student visa take?",
        a: [
          "Processing times change through the year and differ by country and by where you apply from. Some take a few weeks, others several months, and appointment slots can be busy before the main intakes. Apply as soon as you have your visa documents. We will give you the current timeline when you apply.",
        ],
      },
      {
        q: "I have been refused a visa before. Can I still apply?",
        a: [
          "Yes. A previous refusal does not stop you from applying again, but you must declare it and address the reasons in your new application. We review your refusal letter with you and help you prepare a stronger application.",
        ],
      },
      {
        q: "Will I have a visa interview?",
        a: [
          "For the USA, a visa interview is standard. Other countries may hold a credibility interview or ask follow-up questions. We prepare you with the questions you are likely to be asked about your course, funding and plans.",
        ],
      },
      {
        q: "Can I bring my family with me?",
        a: [
          "It depends on the country and your level of study, and these rules have changed recently in several countries. Some allow partners and children to join certain students, others restrict it. Ask us and we will tell you the current position for your destination.",
        ],
      },
    ],
  },
  {
    id: "life-abroad",
    title: "Life abroad and after graduation",
    items: [
      {
        q: "Can I work while I study?",
        a: [
          "In all seven of our destinations, most international students can work part-time during term and more during holidays. The number of hours allowed is set by each government and can change, so we confirm the current limit for your visa.",
          "Plan your budget so that you do not depend on part-time work to pay your tuition.",
        ],
      },
      {
        q: "Can I stay and work after I graduate?",
        a: [
          "Each of our destinations offers some route for graduates to stay and look for work or gain experience, such as the UK Graduate Route or Canada's post-graduation work permit. The length and conditions differ and change over time. We explain the current options when you choose your country.",
        ],
      },
      {
        q: "Will you help me find accommodation?",
        a: [
          "Yes. Most universities offer student halls for first-year international students, and we help you apply on time. We can also point you to trusted private student housing.",
        ],
      },
      {
        q: "What happens after I arrive?",
        a: [
          "You collect any residence documents, register with your university and attend international student orientation. We give you a pre-departure checklist covering what to pack, opening a bank account and registering with a doctor, and you can still message us after you land.",
        ],
      },
    ],
  },
];
