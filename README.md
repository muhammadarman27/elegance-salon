# Elegance Salon Management System (MERN)

React (Vite) + Tailwind + Express + MongoDB. JWT auth with role-based access (admin / receptionist / stylist).

## Run it
```bash
# 1) API
cd server && npm install
cp .env.example .env          # set MONGO_URI and a long random JWT_SECRET
npm run seed                  # demo admin, staff, services, inventory, testimonials
npm run dev                   # http://localhost:5000

# 2) Web app (new terminal)
cd client && npm install
cp .env.example .env          # VITE_API_URL=http://localhost:5000/api
npm run dev                   # http://localhost:5173
```

## Demo logins (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@elegancesalon.com | Admin@12345 |
| Receptionist | reception@elegancesalon.com | Elegance@123 |
| Stylist | sana@elegancesalon.com | Elegance@123 |

## Who can do what
| Area | Admin | Receptionist | Stylist |
|---|---|---|---|
| Dashboard + charts | yes | yes | own schedule only |
| Appointments (book / reschedule / cancel / payment) | yes | yes | view own, mark complete |
| Clients CRM | yes (delete too) | yes | no |
| Inventory + purchase orders | yes | yes | no |
| Staff, shifts, commission payout | yes | no | own earnings only |

## API map
`/api/auth` login, logout, me, register (admin) · `/api/public` services, testimonials, availability, book, feedback
`/api/services` · `/api/clients` · `/api/appointments` (+ `/availability`, `/:id/reschedule|status|payment`)
`/api/inventory` (+ `/:id/adjust`, `/orders`) · `/api/staff` (+ `/commissions`, `/commissions/summary`, `/commissions/pay`)
`/api/feedback` (moderation) · `/api/reports` (`/summary`, `/overview`)

## Notes
- JWT is stored in an httpOnly cookie AND returned in the login response; the Axios interceptor sends it as a Bearer header too. To go cookie-only, delete the `localStorage` lines in `AuthContext.jsx` and `api.js`.
- Slot availability uses the server's local time zone. Set `TIMEZONE` in `.env` for the charts.
- Edit your company details in `client/src/pages/Contact.jsx` (the `COMPANY` object).
![Home page](screenshots/home.png)