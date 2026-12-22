/**
 * VERIFIED SURFACE TREATMENTS — sourced from ADD MET treatment sheets.
 * Sheet numbering in the source documents skips "2)"; no treatment has been
 * invented to fill the gap. Images are those embedded in each sheet; confirm
 * usage rights for any that are not ADD MET's own photographs.
 */
import { withBase } from "@/lib/basePath";

export type SpecRow = { label: string; value: string };

export type Treatment = {
  slug: string;
  name: string;
  short: string;
  overview: string[];
  properties: string[];
  benefits: string[];
  applications: string[];
  specs: SpecRow[];
  industries: string[]; // industry slugs
  images: { src: string; alt: string }[];
  /** Optional before/after photo pair of the same component, shown as a comparison slider. */
  beforeAfter?: { before: string; after: string; alt: string; caption?: string; illustration?: boolean };
  sortOrder: number;
  /** Catalogue group slug (see catalog.ts). Set for services managed in the admin panel. */
  category?: string;
};

export const treatments: Treatment[] = [
  {
    slug: "chemical-nickel",
    name: "Chemical Nickel (Electroless Nickel)",
    short: "Auto-catalytic nickel deposit with uniform thickness over the entire part — no excess at high points.",
    overview: [
      "Chemical nickel plating uses an auto-catalytic chemical reaction to deposit a coating onto a wide range of substrates.",
      "Coatings can be applied in very thin deposits (minimum 5 µm) with uniformity and dimensional precision on most metallic substrates, including low-alloy and high-alloy steels, non-ferrous metals (copper, brass, bronze, Inconel, etc.) as well as aluminium, titanium and magnesium alloys.",
      "The deposit is uniform, eliminating the need for finish grinding in most cases.",
      "The phosphorus content gives a natural lubricity, which helps minimise heat build-up and reduces scoring and galling — very useful for applications such as plastic moulding.",
    ],
    properties: ["Uniform thickness", "Increased surface hardness", "Natural lubricity", "Dimensional precision"],
    benefits: [
      "No excess or shortfall of deposit at high points",
      "Deposits with excellent physical and chemical properties",
      "Coats surfaces that would be difficult or impossible to electroplate",
      "Uniform deposit thickness over the entire surface of the part",
      "Increases surface hardness",
      "Can make otherwise non-weldable materials weldable",
    ],
    applications: [
      "Oil and gas",
      "Automotive",
      "Injection moulding",
      "Food and pharmaceutical",
      "Packaging",
      "Electronics",
      "Aerospace and defence",
      "Textile",
      "Specialised machinery and equipment",
    ],
    specs: [
      { label: "Process", value: "Auto-catalytic (electroless) deposition" },
      { label: "Minimum deposit", value: "5 µm" },
      {
        label: "Substrates",
        value: "Low & high alloy steels; copper, brass, bronze, Inconel; aluminium, titanium and magnesium alloys",
      },
    ],
    industries: [
      "oil-and-gas", "automotive", "injection-moulding", "food-and-pharmaceutical", "packaging",
      "electronics", "aerospace-and-defence", "textile", "specialised-machinery",
    ],
    images: [
      { src: withBase("/images/mould-cavity-coated.webp"), alt: "Chemical nickel coated mould cavity" },
      { src: withBase("/images/precision-pins-plated.webp"), alt: "Plated precision pins" },
    ],
    beforeAfter: {
      before: withBase("/images/before/mould-cavity-coated.webp"),
      after: withBase("/images/mould-cavity-coated.webp"),
      alt: "Mould cavity",
      illustration: true,
    },
    sortOrder: 1,
  },
  {
    slug: "electroless-nickel-ptfe",
    name: "Electroless Nickel PTFE Composite Coating",
    short: "Electroless nickel with co-deposited PTFE for a low-friction, non-stick, wear- and corrosion-resistant surface.",
    overview: [
      "Electroless Nickel PTFE (EN-PTFE) is a composite coating for demanding industrial and engineering applications.",
      "It combines the excellent corrosion and wear resistance of electroless nickel with the superior lubricity, non-stick properties and low coefficient of friction of PTFE (polytetrafluoroethylene).",
      "The aim is to improve component performance, reduce friction, minimise wear and extend service life in demanding industrial environments.",
    ],
    properties: ["Low coefficient of friction", "Superior non-stick", "Excellent corrosion resistance", "Improved wear resistance"],
    benefits: [
      "Reduced sticking and material adhesion",
      "Uniform coating thickness, including complex geometries",
      "Improved release and mould performance",
      "Less friction and wear, so components last longer",
    ],
    applications: [
      "Automotive components",
      "Plastic injection moulds",
      "Rubber moulds",
      "Textile machinery components",
      "Food processing equipment (subject to applicable compliance requirements)",
      "Pharmaceutical machinery components",
      "Hydraulic and pneumatic components",
      "Precision engineering parts",
      "Industrial rollers and sliding components",
      "Packaging machinery",
    ],
    specs: [
      { label: "Composition", value: "Electroless nickel matrix + co-deposited PTFE particles" },
      { label: "Thickness distribution", value: "Uniform, including complex geometries" },
    ],
    industries: ["automotive", "injection-moulding", "textile", "food-and-pharmaceutical", "packaging", "valves-and-pumps"],
    images: [
      { src: withBase("/images/en-ptfe-mould-blocks.webp"), alt: "Mould blocks with electroless nickel PTFE coating" },
      { src: withBase("/images/en-ptfe-bushings.webp"), alt: "Coated cylindrical bushings" },
    ],
    beforeAfter: {
      before: withBase("/images/before/en-ptfe-mould-blocks.webp"),
      after: withBase("/images/en-ptfe-mould-blocks.webp"),
      alt: "Mould blocks",
      illustration: true,
    },
    sortOrder: 2,
  },
  {
    slug: "black-electroless-nickel",
    name: "Black Electroless Nickel Coating",
    short: "Conductive, low-reflectivity black nickel finish with lubricity, hardness and corrosion resistance.",
    overview: [
      "Black electroless nickel coating provides a conductive black surface finish. It offers exceptional lubricity, uniform deposition, hardness and corrosion resistance.",
      "It is best suited to providing corrosion resistance in high-chloride environments, while reducing reflectivity on the surface.",
      "It is ideal for parts where a non-reflective surface is needed.",
    ],
    properties: ["Good corrosion resistance", "Homogeneous, uniform appearance", "Electrically conductive", "Low reflectivity"],
    benefits: [
      "Precise plating thickness with hardness and corrosion resistance",
      "Corrosion protection in high-chloride environments",
      "Non-reflective black finish",
    ],
    applications: ["Parts that need a non-reflective surface", "Components exposed to high-chloride environments"],
    specs: [
      { label: "Finish", value: "Black, low reflectivity" },
      { label: "Electrical", value: "Conductive" },
    ],
    industries: [],
    images: [
      { src: withBase("/images/black-en-threaded-rings.webp"), alt: "Threaded rings with black electroless nickel finish" },
      { src: withBase("/images/black-en-wall-panel.webp"), alt: "Laser-cut panel with black non-reflective finish" },
    ],
    beforeAfter: {
      before: withBase("/images/before/black-en-threaded-rings.webp"),
      after: withBase("/images/black-en-threaded-rings.webp"),
      alt: "Threaded rings",
      illustration: true,
    },
    sortOrder: 2.5,
  },
  {
    slug: "enlube-coating",
    name: "ENLUBE Coating",
    short: "Lubricious nickel–molybdenum co-deposit for load, pressure and temperature where liquid lubricants fail.",
    overview: [
      "ENLUBE coating is a co-deposit of nickel and molybdenum and is lubricious in nature. It helps reduce wear on parts and improves the coefficient of friction, where load-carrying capacity and operating pressure matter.",
      "It suits applications where liquid lubricants and traditional fluorinated coatings are impractical or could fail due to load or temperature.",
      "By reducing wear, galling and heat generation, the coating reduces running and maintenance costs, machine downtime and operating limits.",
      "ENLUBE coating can operate up to 450 °C in atmospheric conditions and up to 750 °C in vacuum.",
    ],
    properties: [
      "Low coefficient of friction and wear resistance",
      "Excellent lubricity",
      "Outstanding corrosion resistance",
      "High temperature stability",
    ],
    benefits: [
      "Not affected by moisture, oils, greases, dust or dirt — and does not pick up dirt like oil or grease",
      "Excellent corrosion resistance",
      "Maintains lubricity across a wide temperature range under high load, pressure and speed",
      "Reduces operational noise and improves process efficiency",
      "Excellent sliding and wear resistance, usually better than chrome-plated components",
      "Superior adhesion to all metals, including aluminium and titanium",
      "Acts as a permanent lubricant, increasing the life of coated parts",
    ],
    applications: [],
    specs: [
      { label: "Composition", value: "Nickel + molybdenum co-deposit" },
      { label: "Max. operating temperature (atmosphere)", value: "450 °C" },
      { label: "Max. operating temperature (vacuum)", value: "750 °C" },
    ],
    industries: [],
    images: [
      { src: withBase("/images/enlube-gear-housing.webp"), alt: "Gear assembly in a housing" },
      { src: withBase("/images/enlube-linear-slide.webp"), alt: "Linear slide component" },
    ],
    beforeAfter: {
      before: withBase("/images/before/enlube-gear-housing.webp"),
      after: withBase("/images/enlube-gear-housing.webp"),
      alt: "Gear housing",
      illustration: true,
    },
    sortOrder: 3,
  },
  {
    slug: "electroless-nickel-carbide",
    name: "Electroless Nickel Carbide Coating",
    short: "Metal-matrix nickel coating with suspended carbide particles for high hardness and abrasion resistance.",
    overview: [
      "A metal-matrix coating comprising nickel with suspended carbide particles. It gives precise thickness even in holes and complex geometries.",
      "Thickness usually ranges between 10 and 100 µm, with excellent abrasion resistance and high hardness after thermal annealing. The coating is dense and without porosities.",
      "Applicable to many common metals and alloys, covering entire surfaces or selected critical areas — increasing lifetime and minimising maintenance-related downtime from replacing high-wear parts.",
    ],
    properties: ["High hardness", "High abrasion resistance", "Deposition uniformity", "High corrosion resistance"],
    benefits: [
      "Reduces costs compared with ceramic-like coatings",
      "No additional grinding, polishing or lapping necessary",
    ],
    applications: [
      "Internal combustion engine bores",
      "Cylinder bores, pistons and cylinder linings",
      "Textile machinery parts",
      "Tools",
      "Injection moulding",
      "Rotary housings",
      "Gauge blocks",
    ],
    specs: [
      { label: "Composition", value: "Nickel matrix with suspended carbide particles" },
      { label: "Typical thickness", value: "10 – 100 µm" },
      { label: "Hardness", value: "High hardness after thermal annealing" },
      { label: "Structure", value: "Dense, without porosities" },
    ],
    industries: ["textile", "injection-moulding"],
    images: [
      { src: withBase("/images/en-carbide-cylinder-bore.webp"), alt: "Coated cylinder bore" },
      { src: withBase("/images/en-carbide-seal-rings.webp"), alt: "Coated rings" },
      { src: withBase("/images/en-carbide-housings.webp"), alt: "Coated housings" },
    ],
    beforeAfter: {
      before: withBase("/images/before/en-carbide-cylinder-bore.webp"),
      after: withBase("/images/en-carbide-cylinder-bore.webp"),
      alt: "Cylinder bore",
      illustration: true,
    },
    sortOrder: 4,
  },
  {
    slug: "electroless-nickel-silicon-dioxide",
    name: "Electroless Nickel Silicon Dioxide Coating",
    short: "Self-lubricating, non-stick hard coating with exceptional mould-release properties.",
    overview: [
      "Nickel silicon dioxide is a coating with self-lubricating properties. It provides a lubricious, hard, uniform coating that is accurately deposited.",
      "Its self-lubricating properties make it ideal for components and assemblies that cannot use conventional lubricants.",
      "It is an excellent mould-release and non-stick coating offering high hardness and superior adhesive-wear resistance — extremely popular in the mould industry for its release properties.",
    ],
    properties: ["Increased surface hardness", "High thermal stability", "Can be deposited on multiple materials", "High corrosion resistance"],
    benefits: [
      "Non-stick: reduces adhesion of products and liquids without contamination",
      "Stable at high operating temperatures — an advantageous alternative to PTFE coating",
      "Inhibits corrosion, reduces chemical attack and provides easier release",
      "Can be re-applied many times, minimising the cost of new components",
      "Increases component lifespan",
    ],
    applications: ["Mould release", "Components that cannot use conventional lubricants"],
    specs: [
      { label: "Composition", value: "Nickel with silicon dioxide" },
      { label: "Function", value: "Self-lubricating, non-stick, mould release" },
      { label: "Re-application", value: "Can be re-applied many times" },
    ],
    industries: ["injection-moulding"],
    images: [{ src: withBase("/images/en-sio2-tablet-press.webp"), alt: "Coated tablet press turret and punches" }],
    beforeAfter: {
      before: withBase("/images/before/en-sio2-tablet-press.webp"),
      after: withBase("/images/en-sio2-tablet-press.webp"),
      alt: "Tablet press turret",
      illustration: true,
    },
    sortOrder: 5,
  },
  {
    slug: "stainless-steel-passivation",
    name: "Stainless Steel Passivation",
    short: "Chemical treatment that removes free iron and forms a protective passive film against corrosion.",
    overview: [
      "Passivation is a chemical treatment widely used in metal finishing to prevent corrosion.",
      "For stainless steel, the process uses nitric acid or citric acid to remove free iron from the surface.",
      "The treatment leads to a protective oxide layer — a passivation film — that is less likely to react chemically with air and cause corrosion.",
      "Passivation is a post-fabrication best practice for newly machined stainless steel parts and components.",
    ],
    properties: ["Protective passive oxide film", "Free-iron removal"],
    benefits: [
      "Chemical film barrier against rust",
      "Extended product life",
      "Removal of contamination from the product surface",
      "Reduced need for maintenance",
    ],
    applications: ["Newly machined stainless steel parts and components"],
    specs: [
      { label: "Substrate", value: "Stainless steel" },
      { label: "Chemistry", value: "Nitric acid or citric acid" },
    ],
    industries: [],
    images: [{ src: withBase("/images/passivated-components.webp"), alt: "Stainless steel components" }],
    beforeAfter: {
      before: withBase("/images/before/passivated-components.webp"),
      after: withBase("/images/passivated-components.webp"),
      alt: "Stainless steel components",
      illustration: true,
    },
    sortOrder: 6,
  },
  {
    slug: "mechanical-surface-treatment",
    name: "Mechanical Surface Treatment",
    short: "Abrasive-media treatment that cleans and textures surfaces without dimensional change.",
    overview: [
      "This process can be tailored with different abrasive media to address a variety of surface materials.",
      "After mechanical treatment, the object is left in its natural form, without any dimensional change, and contaminant-free.",
    ],
    properties: ["No dimensional change", "Contaminant-free finish", "Tailored abrasive media"],
    benefits: [
      "Adds texture or roughness to a smooth surface",
      "Smooths rough surfaces and removes surface contamination",
      "Increases adhesion for additional finishing",
    ],
    applications: [
      "Removing scale and sand when fettling castings",
      "Removing black scale and rust from the substrate",
      "Removing discoloration or welding scale from metal surfaces",
    ],
    specs: [{ label: "Dimensional change", value: "None" }],
    industries: [],
    images: [
      { src: withBase("/images/mechanical-mould-a.webp"), alt: "Mould after mechanical treatment" },
      { src: withBase("/images/mechanical-mould-b.webp"), alt: "Mould after mechanical treatment" },
    ],
    beforeAfter: {
      before: withBase("/images/mechanical-mould-a.webp"),
      after: withBase("/images/mechanical-mould-b.webp"),
      alt: "Mould cavity",
      caption: "The same mould cavity before and after mechanical surface treatment. Drag the handle to compare.",
    },
    sortOrder: 7,
  },
];
