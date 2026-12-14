# SplitNest 🏠

Split rent, electricity, mess and grocery bills with your hostel or PG roommates, and see who owes whom.

Built with the MERN stack: **MongoDB, Express, React, Node.js**.

## Features

- Sign up and log in (passwords hashed with bcrypt, JWT tokens)
- Create a room and invite roommates with a 6-letter join code
- Add bills by category (rent, electricity, mess, groceries, wifi, other) and split them equally among everyone or only some people
- Monthly view: total spent and a breakdown by category
- Balances: who gets money back and who owes
- **Debt simplification:** turns everyone's balances into the fewest possible payments
- Settle up with a **UPI pay link** (opens GPay / PhonePe / Paytm with the amount filled in) and "Mark as paid"
- **WhatsApp reminder** with a ready-made message

## How "who owes whom" works

1. For each person: `net = money they paid − their share of the bills` (payments already made are counted too).
   Positive = they get money back. Negative = they owe.
2. Sort people who owe and people who are owed, biggest first. Match the biggest debtor with the biggest creditor, pay the smaller of the two amounts, and repeat.

The maths is done in paise (whole numbers) so there are no rounding errors like `0.1 + 0.2 = 0.30000000000000004`. See `server/utils/balances.js`.

## Project structure

```
roomsplit/
├── server/                 Express API
│   ├── index.js            starts the server, connects to MongoDB
│   ├── models/             User, Group, Expense, Settlement (Mongoose schemas)
│   ├── routes/             auth.js (register/login/profile), groups.js (rooms, bills, balances)
│   ├── middleware/auth.js  checks the JWT token
│   └── utils/balances.js   balance + debt simplification logic
└── client/                 React app (Vite)
    └── src/
        ├── api.js          fetch helper that adds the token
        ├── AuthContext.jsx keeps the logged-in user
        ├── pages/          AuthPage, Dashboard, GroupPage, Profile
        └── components/     Navbar, AddExpenseForm, Balances
```

## API

| Method | Route | What it does |
|---|---|---|
| POST | `/api/auth/register` | create account |
| POST | `/api/auth/login` | log in, returns a token |
| GET / PUT | `/api/auth/me` | get or update my profile (name, UPI ID) |
| GET / POST | `/api/groups` | my rooms / create a room |
| POST | `/api/groups/join` | join with a code |
| GET | `/api/groups/:id` | room details |
| GET / POST | `/api/groups/:id/expenses` | list bills (`?month=2026-12`) / add a bill |
| DELETE | `/api/groups/:id/expenses/:expenseId` | delete a bill |
| GET | `/api/groups/:id/balances` | balances + suggested payments |
| GET / POST | `/api/groups/:id/settlements` | payment history / record a payment |

## Run it on your PC

You need Node.js 18 or newer and a free MongoDB Atlas database.

```bash
# 1. Backend
cd server
npm install
copy .env.example .env      # then put your MongoDB URI and a JWT secret in .env
npm run dev                 # http://localhost:5000

# 2. Frontend (in a second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

## Author

Aayush Pardeshi
