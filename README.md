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

### Online contract signature (`/sign`)

From a booking, "Envoyer pour signature" sends the client a WhatsApp link to `/sign/#d=…`. The contract details travel inside the link (after `#`, so they are never sent to the server). The client reads the contract on their phone, types their name, signs with a finger and accepts the conditions; the page adds the date, time and a SHA-256 fingerprint of the contract, builds the signed PDF and lets the client send it to the agency on WhatsApp (or download it).

There is no server in this demo: if the link is opened in the same browser as the dashboard, the signature comes back to the booking automatically. Otherwise the owner taps "Marquer comme signé" when the signed PDF arrives. A real version would store the contract and the signature in a database (for example Supabase) so the dashboard updates from any phone.
