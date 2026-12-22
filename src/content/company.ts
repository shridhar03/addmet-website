/**
 * VERIFIED COMPANY CONTENT
 * ------------------------------------------------------------------
 * Every statement in this file is taken from ADD MET's own documents
 * (About Us, treatment sheets 1, 3–7, "Why to choose AddMet", visiting card).
 * Wording has been lightly corrected for grammar only — no capability,
 * figure or claim has been added.
 *
 * This file is the fallback used when the database is not configured, and the
 * source of `db/seed.sql`. Once the database is live, the admin
 * dashboard is the place to edit content.
 */
import { withBase } from "@/lib/basePath";

export const company = {
  name: "ADD MET Surface Technology",
  legalName: "AddMet Surface Technology",
  tagline: "Engineering precision, performance, and protection through advanced surface technology solutions.",
  address: {
    line1: "Plot No. D-12, M.I.D.C.",
    locality: "Shiroli",
    city: "Kolhapur",
    region: "Maharashtra",
    postalCode: "416122",
    country: "IN",
  },
  phone: "+91 88794 30795",
  phoneHref: "tel:+918879430795",
  email: "addmetindia@gmail.com",
  website: "www.addmet.in",
  gstin: "27EXAPK7553M1ZX",
  /** Name shown in the privacy notice. Leave empty until ADD MET names the person. */
  grievanceOfficer: "",
} as const;

export const about = {
  intro:
    "We are a chemical nickel and special plating process service provider for critical and precision metal components.",
  paragraphs: [
    "We provide value-added surface treatment to metal components, adding functional properties to the surface of multiple substrates.",
    "We are capable of treating small parts through to large parts with chemical nickel plating and advanced plating.",
    "ADD MET is known for superior, high-quality metal coating services, including corrosion resistance, wear resistance, abrasion resistance, high hardness, lubricious and high-temperature-stability coatings. Our chemical nickel functional coatings bring significant tribological and technical improvements.",
    "Our coatings find applications in many areas of the machinery industry, such as injection moulding, textile machines, packaging machines, printing machines, jigs and fixtures, electronic components, and valves and pumps.",
    "Our short delivery times, our flexibility, the quality of our treatments and our services allow us to benefit from an excellent reputation with our customers.",
  ],
  coatingProperties: [
    "Corrosion resistance",
    "Wear resistance",
    "Abrasion resistance",
    "High hardness",
    "Lubricious coatings",
    "High-temperature stability",
  ],
};

/** Name, qualification and photograph supplied by ADD MET (Dec 2026). The rest restates the About Us text. */
export const founder = {
  name: "Balakrishna Kawade",
  qualification: "B.Tech Chemical Technology",
  photo: { src: withBase("/images/founder-balakrishna-kawade.webp"), alt: "Balakrishna Kawade, founder of ADD MET Surface Technology" },
  paragraphs: [
    "Balakrishna Kawade is the founder of ADD MET Surface Technology and holds a B.Tech in Chemical Technology.",
    "Chemical nickel plating builds a coating through a chemical reaction, so chemistry is at the centre of the work we do.",
    "From MIDC Shiroli, Kolhapur, the company treats small to large metal components, adding properties such as corrosion resistance, wear resistance and high hardness. The aim is dependable coating quality, short delivery times and flexible service for every customer.",
  ],
};

/** From "Why to choose Electroless Nickel and advance Coating?" */
export const selectionFactors = [
  {
    title: "Wear",
    body: "Consider how your components wear over time, how often they are used and what they contact. Choose electroless nickel coating if you need a durable, hard coating — a good choice for severe conditions.",
  },
  {
    title: "Environment",
    body: "Will the part work in cold, hot or damp conditions? For protection against corrosion, electroless nickel plating provides full protection and improves the part's functionality.",
  },
  {
    title: "Motion",
    body: "Consider how parts move — do they run smoothly or risk jamming? Electroless nickel coating is efficient against friction and retains oil well.",
  },
  {
    title: "Shape",
    body: "Parts may be uniform, smooth or irregular. Chemical nickel suits rough surfaces, holes and irregular geometries.",
  },
];

/** Industries and applications named in the company's documents. */
export const industries = [
  { slug: "oil-and-gas", name: "Oil & Gas", source: "Chemical nickel sheet" },
  { slug: "automotive", name: "Automotive", source: "Chemical nickel sheet" },
  { slug: "injection-moulding", name: "Injection Moulding", source: "Chemical nickel sheet; About Us" },
  { slug: "food-and-pharmaceutical", name: "Food & Pharmaceutical", source: "Chemical nickel sheet" },
  { slug: "packaging", name: "Packaging", source: "Chemical nickel sheet; About Us" },
  { slug: "electronics", name: "Electronics", source: "Chemical nickel sheet; About Us" },
  { slug: "aerospace-and-defence", name: "Aerospace & Defence", source: "Chemical nickel sheet" },
  { slug: "textile", name: "Textile", source: "Chemical nickel sheet; About Us" },
  { slug: "printing", name: "Printing Machines", source: "About Us" },
  { slug: "valves-and-pumps", name: "Valves & Pumps", source: "About Us" },
  { slug: "jigs-and-fixtures", name: "Jigs & Fixtures", source: "About Us" },
  { slug: "specialised-machinery", name: "Specialised Machinery & Equipment", source: "Chemical nickel sheet" },
] as const;

/** Company photographs supplied by ADD MET (WhatsApp images). */
export const gallery = [
  { src: withBase("/images/mould-cavity-coated.webp"), alt: "Coated mould cavity with a curved channel", w: 720, h: 889 },
  { src: withBase("/images/mould-blocks-coated.webp"), alt: "Four coated mould blocks", w: 720, h: 540 },
  { src: withBase("/images/flange-ring-coated.webp"), alt: "Coated circular flange ring", w: 720, h: 720 },
  { src: withBase("/images/precision-pins-plated.webp"), alt: "Batch of plated precision pins", w: 720, h: 540 },
  { src: withBase("/images/en-ptfe-mould-blocks.webp"), alt: "Mould blocks with electroless nickel PTFE coating", w: 767, h: 900 },
  { src: withBase("/images/en-ptfe-bushings.webp"), alt: "Coated cylindrical bushings", w: 747, h: 551 },
  { src: withBase("/images/black-en-threaded-rings.webp"), alt: "Threaded rings with black electroless nickel finish", w: 495, h: 619 },
  { src: withBase("/images/black-en-wall-panel.webp"), alt: "Laser-cut panel with black non-reflective finish", w: 675, h: 900 },
] as const;
