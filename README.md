# Super Fast Car

Car rental website for Super Fast Car, Casablanca. One static page (French by default, with English and Arabic), deployed on Vercel.

- `index.html`: the whole site. Phone/WhatsApp, Instagram and the map link are in `CONFIG` near the top of the script.
- `images/cars/`: fleet photos. `images/hero-car.webp`: hero photo.

Images are cached by browsers for 30 days (`vercel.json`). When you replace a photo, give the new file a new name (e.g. `hero-car-v4.webp`) and update `index.html`; otherwise visitors keep seeing the old one.

## Owner dashboard (demo)

`/dashboard` is a demo management space for the owner (French): today's departures and returns, pending requests, alerts (late returns, insurance, technical inspection, oil change, vignette, unpaid balances), a day-by-day planning of every car, bookings (create, confirm, departure, return, extend, payments, printable contract), fleet and maintenance, clients (history, blacklist) and finances (revenue, expenses, profit).

It has no server: data is example data stored in the visitor's browser (`localStorage`), resettable from Paramètres. A booking sent from the site's form in the same browser appears in the dashboard as "En attente". A real version would need a database and a login.

### Rentals, état des lieux and money (dashboard)

- **Digital handover:** at departure and return the owner records mileage, fuel (in eighths), photos of the car, damage marked on a car diagram, equipment, and the client signs on screen. The return shows the departure damage in grey and new damage in red, and bills late days, missing fuel (80 DH per 1/8) and damage.
- **Contracts:** "Contrat PDF" downloads a real PDF (jsPDF, loaded from cdnjs on first use) with the client, car, prices, payments, deposit, both états des lieux (diagram, photos, signatures) and the general conditions.
- **Payments:** every booking keeps a ledger of payments and refunds; deposits are tracked separately (to receive, held, returned, partly or fully kept) and are never counted as revenue.
- **Maintenance:** each car has a service log (oil change, insurance, technical inspection, vignette, tyres, brakes, repairs); an entry creates the expense and updates the car's next oil change or document dates.
- **Finances:** cash received, expenses, real profit, invoiced amount, outstanding balances, deposits held, and profitability per car.

Photos and signatures are stored in the browser's IndexedDB, the rest in `localStorage` (demo data version 3).

### Walk-around videos (état des lieux)

At departure and return the owner can add an optional video of the car ("Filmer le tour", or "Importer une vidéo").

- **Recording:** the dashboard films it itself at 720p, about 1.2 Mbit/s (around 10 MB per minute), and stops at 2 minutes. Imported files must be 45 MB or less.
- **Upload:** the video goes straight to the Supabase storage bucket `handover-videos`, with a progress bar. A copy stays in IndexedDB until the upload succeeds, and pending uploads are retried when the connection comes back.
- **Viewing:** the return form shows the departure video for comparison, and the état des lieux view plays both with a "Télécharger" button. The contract PDF mentions that a video was recorded.
- **Retention:** videos are kept **30 days after the car's return**. While the car is out they are kept 30 days after the planned return date. A daily `pg_cron` job (03:17 UTC) calls the Edge Function `cleanup-videos`, which:
  - deletes expired videos;
  - deletes the videos closest to expiry if storage passes 900 MB (the free plan has 1 GB);
  - removes uploads that were never registered.

  The dashboard then shows "Vidéo supprimée le …". Contracts, photos and signatures are not affected.
- **Access without a login (for now):**
  - The bucket only accepts new files under random UUID paths. It can't be listed, and files can't be overwritten or deleted from the browser.
  - Each video has an unguessable public URL.
  - The list of videos, table `handover_videos`, is only reachable through the `SECURITY DEFINER` functions `register_handover_video`, `set_handover_video_expiry` and `get_handover_videos`, which need the booking's secret video token.
  - Adding an owner login later would let the bucket become private.

### Online contract signature (`/sign`)

From a booking, "Envoyer pour signature" sends the client a WhatsApp link to `/sign/#d=…`. The contract details travel inside the link (after `#`, so they are never sent to the server). The client reads the contract on their phone, types their name, signs with a finger and accepts the conditions; the page adds the date, time and a SHA-256 fingerprint of the contract, builds the signed PDF and lets the client send it to the agency on WhatsApp (or download it).

When the client signs, the page sends the signature to Supabase (project `super-fast-car`). The dashboard checks for new signatures when it opens, every 30 seconds and when the tab comes back into view; the booking then turns "Signé" and the signature goes into the contract PDF, so the client doesn't have to send anything back.

- Each link carries a random secret token for that contract. The table `contract_signatures` can't be read or written directly: row-level security is on and the `anon` role has no table rights. Two `SECURITY DEFINER` functions are the only way in: `submit_contract_signature` (saves one signature per token, first one wins) and `get_contract_signatures` (returns signatures only for tokens you already know). The Supabase advisor flags both as callable by `anon`; that is on purpose.
- The publishable key in the pages is meant to be public.
- If the client is offline, the page falls back to sending the PDF on WhatsApp, and "Marquer comme signé" still works.
