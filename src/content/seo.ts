/**
 * LOCAL SEO COPY
 * ------------------------------------------------------------------
 * Search titles and descriptions for each surface-treatment page, written for
 * the phrases buyers type into Google ("electroless nickel plating Kolhapur",
 * "PTFE coating near me" and so on). Titles stay under ~60 characters and
 * descriptions under ~160 so Google shows them in full.
 *
 * Only the <title>, meta description and structured data use this file; the
 * visible page text still comes from treatments.ts / the admin dashboard.
 */

/** Towns and industrial areas ADD MET serves from MIDC Shiroli. Edit freely. */
export const serviceArea = [
  "Kolhapur",
  "Shiroli MIDC",
  "Gokul Shirgaon MIDC",
  "Kagal",
  "Ichalkaranji",
  "Sangli",
  "Satara",
  "Belagavi",
  "Pune",
] as const;

export const serviceAreaRegions = ["Maharashtra", "Karnataka", "India"] as const;

/** Short local keyword phrase added to page descriptions. */
export const localPhrase = "MIDC Shiroli, Kolhapur";

export type TreatmentSeo = { title: string; description: string; serviceType: string; keywords: string[] };

export const treatmentSeo: Record<string, TreatmentSeo> = {
  "chemical-nickel": {
    title: "Electroless Nickel Plating in Kolhapur",
    description:
      "Chemical (electroless) nickel plating in Kolhapur for moulds, valves, pumps and precision parts. Uniform thickness, corrosion and wear resistance. Get a quote.",
    serviceType: "Electroless nickel plating",
    keywords: ["electroless nickel plating Kolhapur", "chemical nickel plating", "ENP coating Maharashtra", "nickel plating near me"],
  },
  "electroless-nickel-ptfe": {
    title: "Electroless Nickel PTFE Coating in Kolhapur",
    description:
      "Electroless nickel PTFE (Teflon) composite coating in Kolhapur for moulds, bushings and sliding parts. Low friction, non-stick and corrosion resistant.",
    serviceType: "Electroless nickel PTFE composite coating",
    keywords: ["PTFE coating Kolhapur", "nickel PTFE coating", "Teflon nickel coating for moulds", "non-stick coating Maharashtra"],
  },
  "black-electroless-nickel": {
    title: "Black Electroless Nickel Coating, Kolhapur",
    description:
      "Black electroless nickel coating in Kolhapur: conductive, non-reflective black finish with hardness and corrosion resistance, even in high-chloride environments.",
    serviceType: "Black electroless nickel coating",
    keywords: ["black electroless nickel Kolhapur", "black nickel plating", "non-reflective black coating"],
  },
  "enlube-coating": {
    title: "ENLUBE Lubricious Nickel Coating, Kolhapur",
    description:
      "ENLUBE nickel–molybdenum lubricious coating in Kolhapur for parts under load, pressure and heat where oil and grease fail. Get a quote.",
    serviceType: "Lubricious nickel–molybdenum coating",
    keywords: ["ENLUBE coating", "dry lubricant coating Kolhapur", "lubricious nickel coating"],
  },
  "electroless-nickel-carbide": {
    title: "Nickel Carbide Coating in Kolhapur",
    description:
      "Electroless nickel carbide coating in Kolhapur for high hardness and abrasion resistance on cylinder bores, pistons, textile machinery parts and tools. Get a quote.",
    serviceType: "Electroless nickel carbide composite coating",
    keywords: ["nickel carbide coating Kolhapur", "silicon carbide nickel coating", "abrasion resistant coating"],
  },
  "electroless-nickel-silicon-dioxide": {
    title: "Nickel Silicon Dioxide Mould Coating, Kolhapur",
    description:
      "Nickel silicon dioxide coating in Kolhapur: a self-lubricating, non-stick hard coating with excellent mould release for injection moulds. Get a quote.",
    serviceType: "Electroless nickel silicon dioxide coating",
    keywords: ["mould release coating Kolhapur", "injection mould coating", "non-stick mould coating Maharashtra"],
  },
  "stainless-steel-passivation": {
    title: "Stainless Steel Passivation in Kolhapur",
    description:
      "Stainless steel passivation in Kolhapur for newly machined SS parts and components. Removes free iron and forms a protective passive film against rust.",
    serviceType: "Stainless steel passivation",
    keywords: ["SS passivation Kolhapur", "stainless steel passivation near me", "passivation service Maharashtra"],
  },
  "mechanical-surface-treatment": {
    title: "Mechanical Surface Treatment, Kolhapur",
    description:
      "Abrasive-media mechanical surface treatment in Kolhapur that cleans and textures metal parts without dimensional change. Request a quote.",
    serviceType: "Mechanical surface treatment",
    keywords: ["surface finishing Kolhapur", "abrasive blasting Kolhapur", "mechanical surface treatment"],
  },
};
