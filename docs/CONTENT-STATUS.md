# Content Status — what is verified, what is still needed

## Verified (from ADD MET's own documents, published on the site)

| Content | Source document |
|---|---|
| About Us text, coating properties, application sectors | `ABOUT US..pdf` |
| Chemical Nickel (Electroless Nickel): min. 5 µm, substrates, benefits, 9 industries | `1) Chemical nickel .pdf` |
| ENLUBE Coating: Ni–Mo co-deposit, 450 °C (air) / 750 °C (vacuum) | `3) ENLUBE COATING .pdf` |
| Electroless Nickel Carbide: 10–100 µm, applications | `4) Electroless Nickel carbide coating.pdf` |
| Electroless Nickel Silicon Dioxide: non-stick, mould release | `5) Electroless Nickel Silicon Dioxide Coating .pdf` |
| Stainless Steel Passivation: nitric/citric acid | `6) Stainless steel Passivation .pdf` |
| Mechanical Surface Treatment | `7) Mechanical Coating..pdf` |
| "Why choose": Wear, Environment, Motion, Shape | `Why to choose AddMet_.pdf` |
| Address, phone, email, GSTIN | treatment-sheet letterheads + `card.jpeg` |
| Founder name, qualification and photograph (About page) | supplied by ADD MET, Dec 2026 |
| Four component photographs | WhatsApp images (Dec 2026) |

Wording was corrected for grammar only. No figures or claims were added.

## Questions for ADD MET

1. **Which logo is official?** All company documents and the visiting card use a red "ADD" / blue "MET" wordmark. **Confirmed by the client: use the blue-and-gold screenshot logo.** Also supply the logo as a **vector (SVG/AI/PDF)** or a high-resolution transparent PNG. The current file is 578 × 356 px with a dark background and floor reflection. The website uses the screenshot artwork as supplied (original pixels and background, reflection cropped off, outer edge faded into navy). A vector file would make it sharper on high-resolution screens.
2. **Treatment no. 2 is missing.** The sheets are numbered 1, 3, 4, 5, 6, 7. Is there a second treatment to add?
3. **Image rights.** Some pictures in the treatment PDFs (gear housing, linear slide, cylinder bore, rings, passivated parts) look like stock or web images. Confirm ADD MET may publish them, or supply your own photographs.

## Still needed (sections currently show a clearly marked "Awaiting verified information")

| Item | Where it appears | How to add |
|---|---|---|
| Products for sale (names, prices, GST, images, specs) | `/products`, homepage "Featured products" | Admin → Products |
| Certifications (ISO etc.), with certificate copies | `/certifications` | Admin → Website content → Certifications |
| Machinery, tank sizes, max part size, facility photos | `/technology` | Admin → Website content → Page content, key `technology.infrastructure` |
| Inspection / testing methods (thickness, hardness, adhesion) | `/quality` | key `quality.process` |
| Data sheets / brochures | `/resources`, treatment pages | Admin → Website content → Downloads |
| Process parameters per treatment (hardness values, phosphorus %, tolerances) | treatment pages → "Available specifications" | Admin → Website content → Surface treatments |
| Policy decisions: return window, dispatch time, quotation validity, data retention, liability | policy pages, marked **[to be confirmed]** | Edit `src/app/(site)/privacy-policy`, `terms`, `shipping-returns` |
| Customer logos / testimonials | not shown (none were supplied) | add only with written customer permission |
| Domain confirmation (`www.addmet.in` appears on the letterhead) | canonical URLs, sitemap | `NEXT_PUBLIC_SITE_URL` |
