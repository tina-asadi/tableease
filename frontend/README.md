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

| Route | Screen | API calls |
| --- | --- | --- |
| `#/` | Home | none |
| `#/menu` | Menu (sample content) | none |
| `#/reserve` | Guests and date, time bar with crowding levels, floor plan, details, confirmation, waitlist | `GET availability`, `GET tables`, `POST reservations`, `POST waitlist` |
| `#/manage` | Find a booking by number and email, cancel, accept or decline a waitlist hold | `GET reservations/lookup`, `POST reservations/cancel-guest`, `POST reservations/respond-offer` |
| `#/sign-in`, `#/sign-up` | Accounts | `POST auth/login`, `POST auth/register` |
| `#/my-bookings` | Signed-in customer's bookings and cancel | `GET reservations`, `POST reservations/{id}/cancel` |
| `#/staff` | Reservations (filters, status buttons, walk-ins), waitlist, customers, tables and blocked days, daily insights | `reservations/all`, `reservations/staff`, `reservations/{id}/status`, `waitlist`, `customers`, `tables`, `blocked-tables`, `staff/insights` |

## How it is organised

```
src/api.js          every API call, token header, error messages ({code, detail} and field errors)
src/auth.jsx        sign in, sign up, sign out and the current user (token kept in localStorage)
src/router.js       small hash router, no extra package
src/components/ui   shared pieces: floor plan, crowding level, status badge, route guard
src/pages/          one file per screen group
src/styles.css      design tokens (dark default, light theme) and layout
```

The server is the authority for every rule (opening hours, party size, overlaps, who may do what). The screens only show what the API returns, including its error messages. Staff pages are hidden from other users, and the API also answers 401 or 403 if they are called directly.

## Known limits in this version

- No emails are sent (confirmation, waitlist offer, password reset).
- Opening hours and closing dates are backend settings; there is no screen to edit them.
- Deactivating a table does not cancel its existing bookings (the prototype did); the API leaves them in place.
- The insights screen shows the daily totals the API provides, not the prototype's charts.
- The menu is static sample content.
