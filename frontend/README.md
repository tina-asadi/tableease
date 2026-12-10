# TableEase frontend

React single-page app for TableEase. It talks to the Django REST API in `../backend` and has the same screens and look as the prototype.

## Run it

Start the backend first (see the root README), then:

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173, /api is proxied to http://127.0.0.1:8000
```

Demo accounts created by `python manage.py seed`: staff `staff` / `staffpass123`, customer `guest` / `guestpass123`.

Production build: `npm run build` (output in `dist/`). For a deployed build set `VITE_API_URL` to the API address (see `.env.example`) and add the site address to `CORS_ALLOWED_ORIGINS` and `ALLOWED_HOSTS` in the backend settings.

## Screens

The look is the prototype's own: its CSS files are copied unchanged into `src/css/`, and the pages use the same markup and class names. What changed is where the data comes from: the demo's invented bookings are replaced by the API.

| Route | Screen | API calls |
| --- | --- | --- |
| `#/` | Home: dish orbit slider, theme colour per dish, "next open evening" line | `GET availability` |
| `#/menu` | Menu: coverflow dish carousel and the full menu (sample content) | none |
| `#/about`, `#/contact` | About and Contact (sample address) | none |
| `#/reserve` | Party card, day heat strip, time bar with free tables per time, floor plan with chairs, seating wishes, table settings preview, details form, ticket, waitlist | `GET availability`, `GET tables`, `POST reservations`, `POST waitlist` |
| `#/manage` | Find a booking by number and email, ticket, cancel, accept or decline a waitlist hold with countdown | `GET reservations/lookup`, `POST reservations/cancel-guest`, `POST reservations/respond-offer` |
| `#/sign-in`, `#/sign-up`, `#/forgot` | Accounts | `POST auth/login`, `POST auth/register` |
| `#/my-bookings` | Signed-in customer's bookings and cancel | `GET reservations`, `POST reservations/{id}/cancel` |
| `#/staff` | Live floor (service time, table detail, block a table for the day), reservations with walk-ins, customers with history, tables, opening hours (read only), insights charts | `reservations/all`, `reservations/staff`, `reservations/{id}/status`, `waitlist`, `customers`, `tables`, `blocked-tables`, `staff/insights` |

## How it is organised

```
src/api.js          every API call, token header, error messages ({code, detail} and field errors)
src/auth.jsx        sign in, sign up, sign out and the current user (token kept in localStorage)
src/router.js       small hash router, no extra package
src/app-context.jsx theme, toast message and the dish slider shared by Home and Menu
src/data.js         dishes, full menu and restaurant details (sample content)
src/art.js          floor plan, table settings and ticket pattern (SVG)
src/lib.js          small helpers (times, dates, table field names)
src/css/            the prototype's styles, unchanged, plus a few lines in extra.css
src/pages/          one file per screen group
```

The server is the authority for every rule (opening hours, party size, overlaps, who may do what). Seating wishes and occasions only change how the free tables are ranked on screen. Staff pages are hidden from other users, and the API also answers 401 or 403 if they are called directly.

## Known limits in this version

- No emails are sent (confirmation, waitlist offer, password reset).
- Opening hours are backend settings, so the Opening hours tab only shows them. There is no "close this day" in the API; block tables on the Live floor instead.
- Deactivating a table does not cancel its existing bookings (the prototype did); the API leaves them in place.
- Waitlist guests are not told by email when a table opens, and there is no public way to look up a waitlist spot, so staff pass on the reservation number of the hold.
- Editing a customer's contact details (prototype only) is not in the API.
- The "Confirm attendance" button of the prototype is left out because the API has no such status.
- The menu is static sample content.
