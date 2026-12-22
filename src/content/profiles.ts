/**
 * ADD MET's own pages on other websites, published as schema.org sameAs links so
 * search engines and AI agents can confirm they all describe the same business.
 * Add a page only after checking that it really is ADD MET's (matching GST number,
 * address or owner). A wrong link here ties the business to someone else's page.
 */
export const profiles: string[] = [
  "https://m.indiamart.com/addmet-surface-technology", // same name, city and coatings, including ENLUBE
  "https://www.exportersindia.com/addmet-surface-technology-kolhapur/", // same GST number
  "https://www.maharashtradirectory.com/companyinfo/addmet-surface-technology-kolhapur-153418.html", // same plot address
];
