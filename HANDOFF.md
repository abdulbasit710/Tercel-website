# TERCEL website handoff

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Use `npm run build`, `npm run typecheck`, and `npm run lint` for verification.

## Content and integration notes

- Contact form validates the required fields and opens a prepared email in the visitor's email application. No server-side form service is configured; the visitor must send the email there.
- HR Consultation and Executive Education enquiries address both `drvidya@tercelae.com` and `sharmila@tercelae.com`; all other interests address Dr. Vidya.
- The public Gallery is read-only. Open `/uploader` to sign in with `GALLERY_ADMIN_PASSWORD` and add, replace, rename, or delete photographs. Local uploads are written to `data/gallery/` by default, or `GALLERY_STORAGE_DIR` when set. The deployed gallery uses Firebase Storage for images and Cloud Firestore collection `galleryPhotos` for metadata. Configure `FIREBASE_SERVICE_ACCOUNT_JSON` (the full service account JSON, secret) and `FIREBASE_STORAGE_BUCKET` in Vercel Production, then redeploy. The server-side Admin SDK serves images through the gallery image route; Firestore and Storage client rules can deny all access. The local gallery does not migrate automatically. JPG, PNG and WebP images up to 4 MB are supported.
- The source documents disagree on the AFAAQ participant figure (508, 560, and more than 500), University of Dubai programme reach (20,000+ versus 25,000+), and some degree details. The public site omits the disputed specifics.
- The Founder’s Story page has editorial copy based on the founder information provided. The `/book` route is retained so existing links keep working; its navigation label and enquiries now say Founder’s Story.
- Coaching now uses the supplied Calendly event `https://calendly.com/abubakarbusiness2000/30min` through a popup button, with a direct-link fallback and a separate contact enquiry. The Calendly screenshots supplied with the link showed the host as "abu bakar", weekday 9 am–5 pm availability, and Notetaker on. Confirm the intended host, availability, and recording/note-taking settings with the client before publishing; replace the link in `components/CalendlyBookingButton.tsx` if they provide the final event URL.
- Coaching has its own `/coaching` page and header, mobile, and footer links. The former `/services/coaching-advisory` route permanently redirects there.
- HR Consultation includes an AI generated illustrative photograph at `public/images/hr-consultation.webp`. Its generation prompt requested a candid, diverse HR leadership team in a modern Dubai office, warm natural light, an understated charcoal, ivory and gold palette, and no text or logos. Generated with the built-in image tool.
- HR Consultation is an overview page with four dedicated subpages: employee engagement and wellbeing, performance management systems, process improvement and HR transformation, and HR policies and compliance. Each uses a distinct AI generated illustrative photograph in `public/images/hr-*.webp`, created with the built-in image tool from prompts for candid UAE workplace scenes matching the site's warm editorial palette, without text or logos.
- Service photographs are illustrative. The supplied portrait is used for founder and book sections. Confirm the portrait identifies Dr. Vidya before publication.
- The complete logo and original PNG photos are preserved in `public/images`; optimised WebP versions are used in the site.
- Reviewed 21st.dev component patterns and their listed MIT licenses. Tabs and accordion were implemented locally for exact design and keyboard behaviour; no third-party component source was copied.
