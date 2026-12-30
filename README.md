# The Wok

A responsive, single-page Chinese kitchen and cocktail bar site reconstructed from the supplied screenshots and interaction notes. It uses HTML, CSS, browser JavaScript and one optional Vercel Function. There are no runtime packages or external font, image or video hosts.

## Run locally

Use Node.js 22 or newer. From the folder containing this file, run `npm start` and open [localhost on port 3000](http://localhost:3000). Set `PORT` to choose another port. The preview server binds to all interfaces. Use it on a trusted network.

- `npm test` checks local dates and hours, order totals, request validation, webhook behavior and catalog references. Webhook deliveries are mocked in tests.
- `npm run build` copies public files to `dist/`. Vercel deploys the API separately from `api/`.
- `npm run dev` restarts the local server on server code changes. Refresh the page after editing client files.

## Publish from GitHub to Vercel

1. Extract the ZIP. Put the contents of the project folder in a GitHub repository. Keep `index.html`, `package.json`, `api/` and `vercel.json` together at its root.
2. In Vercel choose **Add New → Project**, import the repository and select the folder containing `vercel.json` as the root.
3. Use the **Other** preset. The included configuration sets the build command to `npm run build` and the output directory to `dist`. No environment variables are needed to preview the site.
4. Select **Deploy**. Future pushes to your production branch trigger new deployments.

If starting from an extracted ZIP and an empty GitHub repo, replace the capitalized placeholders with your GitHub details.

```sh
git init -b main
git add .
git commit -m "Launch The Wok website"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

## Before accepting real requests

By default, the form returns a **draft**. The guest can copy the details. The server does not persist the draft or send it to a restaurant. Avoid collecting real customer data during a demo.

To enable delivery, configure these server-side values in **Vercel → Project → Settings → Environment Variables**, then redeploy.

| Variable | Purpose |
| --- | --- |
| `RESERVATION_WEBHOOK_URL` | HTTPS endpoint operated by your restaurant or reservation service. It must accept a JSON POST and return a successful HTTP status within eight seconds. |
| `RESERVATION_WEBHOOK_TOKEN` | Optional bearer token that the server sends in the Authorization header. |

The server validates the date, time, guest count, zone, contact details and item quantities. It looks up prices in the catalog before sending the fields `guest`, `phone`, `guests`, `date`, `time`, `timeZone`, `zone`, `items`, `currency` and `total`. Each item contains its ID, name, unit price and quantity. Prices are in whole rupees. A successful delivery records a request with the receiving service. Staff still need to confirm availability. There is no payment collection or live seat inventory.

For a public launch, use a trusted endpoint, set rate limits for `/api/reservations` in Vercel Firewall, and provide the appropriate privacy notice for your customer data. Never commit webhook credentials.

## Update content

- **Menu, drinks, prices, combo ratings, offers, ticker and hours** live in `js/data.js`. The first eight dishes appear on the spinning table. Hours default to 12:00–23:30 in Asia/Kolkata time. Review the example menu, prices, discounts, ratings, dietary labels, events and hours with the restaurant.
- **Page layout and copy** are in `index.html` and `style.css`. The original package did not include source or a mobile screenshot. The mobile layout and rotating 3D seating schematic are reconstructions. Replace the seating zones with the venue's real layout.
- **Images** are local WebP assets. Some dishes share an illustrative image. Replace these with verified menu and venue photos before commercial use. Replace cached assets using new filenames if an immediate update is needed.
- **Motion** uses CSS transforms, scroll positions cached on resize, and visibility observers. The site honors reduced motion and uses stills in place of autoplay when data saving is detected. Seven-second muted clips come in 768 px and 1280 px versions.

## Media and licenses

The name, logo, some photographic details and design reference come from the supplied The Wok portfolio archive. Additional imagery was generated for this reconstruction. Confirm permission to publish the brand and supplied material, especially before making the repository public.

- Kitchen footage from [Pexels 5037794](https://www.pexels.com/video/a-chef-cooking-while-wearing-personal-protective-equipment-5037794/).
- Fire footage from [Pexels 2894888](https://www.pexels.com/video/slow-motion-footage-of-a-person-skillfully-mixing-fried-rice-in-a-wok-on-a-high-fire-stove-2894888/).
- Steam footage from [Pexels 8094283](https://www.pexels.com/video/person-putting-dumplings-on-a-mini-bamboo-steamer-8094283/).
- These illustrative video excerpts are covered by the [Pexels license](https://www.pexels.com/license/).
- Archivo, Anton and Caveat Brush are self-hosted with their SIL Open Font License files under `fonts/`.
