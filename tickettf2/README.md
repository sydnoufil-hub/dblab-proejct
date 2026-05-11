# TicketWaala

TicketWaala is a cinema ticket booking system with an Express.js backend, a Microsoft SQL Server database, and a Vite/React frontend.

The older static HTML/CSS/JavaScript frontend still exists in `frontend/` as a reference/fallback, but the main user experience now runs through the React app in `client/`.

The application supports user signup/login, movie discovery, show selection, seat selection, booking creation, payment recording, wallet deduction, admin CRUD screens, and reporting views over ticket sales and activity.

## Table of Contents

- [Tech Stack](#tech-stack)
- [High-Level Architecture](#high-level-architecture)
- [Runtime Data Flow](#runtime-data-flow)
- [Booking and Payment Flow](#booking-and-payment-flow)
- [Authentication Flow](#authentication-flow)
- [Database Model](#database-model)
- [API Overview](#api-overview)
- [Frontend Structure](#frontend-structure)
- [Backend Structure](#backend-structure)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Setup and Run](#setup-and-run)
- [Database Setup](#database-setup)
- [Testing and Health Checks](#testing-and-health-checks)
- [Known Issues and Technical Debt](#known-issues-and-technical-debt)
- [Recommended Improvements](#recommended-improvements)

## Tech Stack

### Backend

- **Node.js**: JavaScript runtime for the server.
- **Express 4**: HTTP server, routing, JSON request parsing, static file serving, and SPA fallback.
- **cors**: Enables cross-origin frontend calls during development.
- **dotenv**: Loads database and port configuration from `.env`.
- **mssql**: SQL Server driver used for SQL authentication mode.
- **mssql/msnodesqlv8**: SQL Server driver path used for Windows authentication mode.
- **msnodesqlv8**: Native driver dependency for trusted Windows authentication.
- **nodemon**: Development restart tool for `server.js`.
- **kill-port**: Frees ports before starting the backend or Vite dev server.

### Frontend

- **React 18**: Main client application under `client/`.
- **Legacy frontend**: Static HTML, CSS, and browser JavaScript under `frontend/`, retained as a migration reference/fallback.
- **Vite 5**: React development server and production bundler.
- **React Router DOM 6**: Client-side routing in the React shell.
- **TanStack React Query 5**: CRUD data fetching/mutation utility used by newer React CRUD hooks.

### Database

- **Microsoft SQL Server**: Main relational database.
- **T-SQL schema script**: `database/ticketwaala.sql` creates tables, seed data, views, and stored procedures.
- **Database access scripts**:
  - `database/create_windows_user_for_ticketwaala.sql`
  - `database/06_fix_ticketwaala_access.sql`

## High-Level Architecture

```text
Browser
  |
  |  Static HTML/JS or React routes
  v
Express server on PORT, default 3000
  |
  |  Parameterized SQL queries through mssql/msnodesqlv8
  v
Microsoft SQL Server database: TicketWaala
```

The Express backend is the central runtime process. It does three jobs:

1. Serves frontend files.
2. Exposes REST-like JSON endpoints.
3. Talks directly to SQL Server.

Static serving behavior:

- `/legacy/*` still serves files from `frontend/` for fallback/reference access.
- If `client/dist/` exists, Express serves the built React client from there.
- If `client/dist/` does not exist, Express falls back to the legacy frontend.
- Unknown non-legacy routes fall back to `client/dist/index.html` when the React build exists, otherwise to `frontend/login.html`.

## Runtime Data Flow

### Admin CRUD data flow

```text
Admin page
  -> fetch("http://localhost:3000/<Resource>")
  -> Express route in server.js
  -> SQL Server table query
  -> JSON response
  -> table/form render in browser
```

The admin modules mostly perform direct CRUD on the database tables:

- `Users`
- `Theaters`
- `Screens`
- `Seats`
- `Shows`
- `Movies`
- `Bookings`
- `Payments`
- `Admins`
- `Reviews`

### Customer booking data flow

```text
Login
  -> user details stored in localStorage
Movies page
  -> selectedMovieId stored in localStorage
Show selection
  -> selectedShowId, selectedScreenId, selectedTheaterId stored in localStorage
Seat selection
  -> selectedSeats stored in localStorage
Payment page
  -> POST /complete-booking or older multi-step booking/payment endpoints
Database transaction
  -> Bookings + Booked_Seats + Payments + optional wallet update
Invoice page
  -> reads localStorage and show details
```

The React customer booking flow still uses `localStorage` for a few cross-page selections. Important keys include:

- `loggedInUserId`
- `loggedInUserRole`
- `loggedInUserName`
- `selectedMovieId`
- `selectedShowId`
- `selectedScreenId`
- `selectedTheaterId`
- `selectedSeats`
- `transactionId`
- `paymentMethod`
- `totalPaid`

## Booking and Payment Flow

There are two booking/payment paths in the codebase.

### Preferred atomic flow: `POST /complete-booking`

`/complete-booking` creates the booking, booked seats, payment row, and wallet deduction in one SQL transaction.

Request body:

```json
{
  "user_id": 1,
  "show_id": 1,
  "seat_ids": [1, 2],
  "total_price": 24.0,
  "payment_method": "Wallet",
  "transaction_id": "TXN-123"
}
```

Server behavior:

1. Opens a SQL transaction.
2. If `payment_method` is `Wallet`, checks `Users.wallet_balance`.
3. Inserts a row into `Bookings`.
4. Inserts each selected seat into `Booked_Seats`.
5. Inserts a row into `Payments`.
6. If wallet payment was used, deducts the amount from `Users.wallet_balance`.
7. Commits the transaction.
8. Rolls back if any step fails.

This route is the safest flow because it avoids partial bookings where a booking exists but seats or payment failed.

### Older multi-step flow

The older legacy files still contain this sequence:

1. `POST /Bookings`
2. `POST /Booked_Seats`
3. `POST /Payments`

This works, but it is less safe because each step is its own request. If the browser closes or a later request fails, partial data can remain.

## Authentication Flow

The backend exposes three login routes that share the same handler:

- `POST /auth/login`
- `POST /login`
- `POST /Login`

Request body:

```json
{
  "email": "admin@example.com",
  "password": "adminpass"
}
```

The server checks:

```sql
SELECT TOP 1 user_id, role, name, email
FROM Users
WHERE email = @email AND password = @password
```

Response body:

```json
{
  "message": "Login successful",
  "user_id": 3,
  "role": "Admin",
  "name": "Admin User",
  "email": "admin@example.com"
}
```

Important security note: passwords are stored and compared as plain text in the current implementation. This is fine for a classroom/demo project, but not safe for production.

## Database Model

The main database is `TicketWaala`.

### Core tables

#### `Users`

Stores application users and admins.

Key columns:

- `user_id`
- `name`
- `email`
- `phone_number`
- `password`
- `role`: `Admin` or `Customer`
- `registered_at`
- `wallet_balance`

#### `Movies`

Stores movie catalog data.

Key columns:

- `movie_id`
- `title`
- `genre`
- `duration`
- `language`
- `release_date`
- `rating`
- `description`
- `poster_url`
- `trailer_url`

#### `Theaters`

Stores theater metadata.

Key columns:

- `theater_id`
- `name`
- `location`
- `total_screens`
- `contact_info`

#### `Screens`

Stores screens inside theaters.

Key columns:

- `screen_id`
- `theater_id`
- `screen_number`
- `total_seats`

Relationship:

- `Screens.theater_id -> Theaters.theater_id`

#### `Seats`

Stores physical seats per screen.

Key columns:

- `seat_id`
- `screen_id`
- `seat_number`
- `seat_type`: `Regular`, `VIP`, or `Premium`
- `price`

Relationship:

- `Seats.screen_id -> Screens.screen_id`

#### `Shows`

Stores scheduled movie screenings.

Key columns:

- `show_id`
- `movie_id`
- `theater_id`
- `screen_id`
- `show_time`
- `available_seats`
- `price`

Relationships:

- `Shows.movie_id -> Movies.movie_id`
- `Shows.theater_id -> Theaters.theater_id`
- `Shows.screen_id -> Screens.screen_id`

#### `Bookings`

Stores user bookings for shows.

Key columns:

- `booking_id`
- `user_id`
- `show_id`
- `booking_time`
- `total_price`
- `payment_status`: `Pending`, `Completed`, `Failed`, or `Success`

Relationships:

- `Bookings.user_id -> Users.user_id`
- `Bookings.show_id -> Shows.show_id`

#### `Booked_Seats`

Stores seats reserved under a booking for a show.

Key columns:

- `booking_id`
- `seat_id`
- `show_id`

Constraints:

- Primary key: `(booking_id, seat_id)`
- Unique: `(seat_id, show_id)`, preventing the same seat from being booked twice for the same show.

Relationships:

- `Booked_Seats.booking_id -> Bookings.booking_id`
- `Booked_Seats.seat_id -> Seats.seat_id`
- `Booked_Seats.show_id -> Shows.show_id`

#### `Payments`

Stores payment records.

Key columns:

- `payment_id`
- `booking_id`
- `user_id`
- `amount`
- `payment_method`: `Card`, `UPI`, or `Wallet`
- `transaction_id`
- `payment_status`: `Success`, `Failed`, or `Pending`
- `payment_date`

Relationships:

- `Payments.booking_id -> Bookings.booking_id`
- `Payments.user_id -> Users.user_id`

#### `Reviews`

Stores user reviews for movies.

Key columns:

- `review_id`
- `user_id`
- `movie_id`
- `rating`
- `review_text`
- `review_date`

Relationships:

- `Reviews.user_id -> Users.user_id`
- `Reviews.movie_id -> Movies.movie_id`

#### `Admins`

Stores admin credentials tied to a `Users` row.

Key columns:

- `admin_id`
- `username`
- `password`

Relationship:

- `Admins.admin_id -> Users.user_id`

### Reporting views

The database script creates these views:

- `Top10Movies`
- `Top5Movies`
- `LowestRatedMovies`
- `MostRecentMovies`
- `ShortestMovies`
- `MostPopularMovies`
- `HighestGrossingMovies`
- `TopRatedMovies`
- `FrequentBookers`
- `MostActiveTheaters`
- `UnpaidBookings`
- `BookingsByGenre`
- `LowTicketSalesShows`
- `RecentReviews`
- `ActiveScreens`
- `PendingPayments`
- `FailedPayments`
- `SuccessfulPayments`

### Stored procedures

The database script creates these stored procedures:

- `UpdateUserBalance`
- `ShowBookingsOfUser`
- `GetUserBalance`
- `CreateAccount`

The current Express API mostly uses inline parameterized SQL queries and does not heavily use these stored procedures.

## API Overview

Base URL in local development:

```text
http://localhost:3000
```

The API is not consistently lowercase. Many canonical routes use table-style capitalization such as `/Users`, `/Movies`, and `/Bookings`. Some lowercase aliases exist near the bottom of `server.js`.

### Health

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health/db` | Checks SQL Server connectivity with `SELECT 1 AS ok`. |

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/auth/login` | Login using email and password. |
| POST | `/login` | Compatibility login route. |
| POST | `/Login` | Compatibility login route. |

### Users

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Users` | Create/register a user. |
| GET | `/Users` | List all users. |
| PUT | `/Users/:user_id` | Update a user. |
| DELETE | `/Users/:user_id` | Delete a user. |

Important behavior:

- Registration trims name, email, password, and phone.
- Registration rejects missing credentials.
- Registration requires password length of at least 8.
- Registration checks duplicate name or email case-insensitively.

### Theaters

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/theaters` | Create a theater. |
| GET | `/theaters` | List theaters. |
| PUT | `/theaters/:theater_id` | Update a theater. |
| DELETE | `/theaters/:theater_id` | Delete a theater. |

### Screens

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Screens` | Create a screen. |
| GET | `/Screens` | List screens. |
| PUT | `/Screens/:screen_id` | Update a screen. |
| DELETE | `/Screens/:screen_id` | Delete a screen. |

### Seats

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Seats` | Create a seat. |
| GET | `/Seats` | List seats. |
| PUT | `/Seats/:seat_id` | Update a seat. |
| DELETE | `/Seats/:seat_id` | Delete a seat. |
| GET | `/Seats/ByScreen/:screen_id` | List seats for a screen. |
| GET | `/Seats/Available?screen_id=&show_id=` | List seats not booked for the show. |

Note: `/Seats/ByScreen/:screen_id` appears multiple times in `server.js`, which should be cleaned up.

### Movies

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Movies` | Create a movie. |
| GET | `/Movies` | List movies. |
| PUT | `/Movies/:movie_id` | Update a movie. |
| DELETE | `/Movies/:movie_id` | Delete a movie and related child data in a transaction. |

Important behavior:

- Movie update merges missing fields with existing database values.
- Movie delete attempts to remove related booked seats, payments, bookings, reviews, and shows before deleting the movie.

### Shows

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/shows` | Create a show. |
| GET | `/Shows` | List shows, optionally filtered by `?movie_id=`. |
| PUT | `/shows/:show_id` | Update a show. |
| DELETE | `/shows/:show_id` | Delete a show. |
| GET | `/ShowsByMovie/:id` | List joined show/theater/screen data for one movie. |
| GET | `/Shows/:show_id/booked-seats` | List booked seat IDs for a show. |
| GET | `/ShowDetails/:show_id` | Get show, movie, and theater details for invoice display. |

### Bookings

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Bookings` | Create a booking and optionally insert provided seats. |
| GET | `/Bookings` | List bookings. |
| PUT | `/Bookings/:booking_id` | Update booking details. |
| DELETE | `/Bookings/:booking_id` | Delete a booking. |
| GET | `/LatestBooking/:user_id` | Get latest booking for a user. |
| POST | `/complete-booking` | Atomic booking + seats + payment + wallet deduction flow. |

### Booked Seats

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Booked_Seats` | Insert one or more booked seats for a booking/show. |
| GET | `/Booked_Seats` | List booked seats. |
| DELETE | `/Booked_Seats/:booking_id/:seat_id` | Delete one booked seat row. |

Important behavior:

- `POST /Booked_Seats` checks if any selected seat is already booked for the same show.
- The database also enforces unique `(seat_id, show_id)`.

### Payments

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Payments` | Create payment and optionally deduct wallet. |
| GET | `/Payments` | List payments. |
| PUT | `/Payments/:payment_id` | Update payment status. |
| DELETE | `/Payments/:payment_id` | Delete payment. |

Important behavior:

- Wallet payments check `Users.wallet_balance`.
- Wallet payments deduct balance after payment insertion.
- This route is not wrapped in the same transaction as booking creation unless the `/complete-booking` route is used.

### Reviews

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Reviews` | Create review. |
| GET | `/Reviews` | List reviews. |
| PUT | `/Reviews/:review_id` | Update review rating/text. |
| DELETE | `/Reviews/:review_id` | Delete review. |

### Admins

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/Admins` | Create admin row. |
| GET | `/Admins` | List admins. |
| PUT | `/Admins/:admin_id` | Update admin row. |
| DELETE | `/Admins/:admin_id` | Delete admin row. |

### Reports

| Method | Endpoint | Data source |
| --- | --- | --- |
| GET | `/Views` | Inline joined query over bookings/users. |
| GET | `/TopRatedMovies` | `TopRatedMovies` view. |
| GET | `/Top5RatedMovies` | Inline query over `Movies`. |
| GET | `/Top10RatedMovies` | Inline query over `Movies`. |
| GET | `/SuccessfulPayments` | `SuccessfulPayments` view. |
| GET | `/ShortestMovies` | Inline query over `Movies`. |
| GET | `/MovieReviews` | Inline joined query over reviews/users/movies. |
| GET | `/PendingPayments` | `PendingPayments` view. |
| GET | `/MostRecentMovies` | `MostRecentMovies` view. |
| GET | `/MostPopularMovies` | `MostPopularMovies` view. |
| GET | `/MostActiveTheaters` | `MostActiveTheaters` view. |
| GET | `/LowTicketSalesShows` | `LowTicketSalesShows` view. |
| GET | `/LowestRatedMovies` | `LowestRatedMovies` view. |
| GET | `/HighestGrossingMovies` | `HighestGrossingMovies` view. |
| GET | `/FrequentBookers` | `FrequentBookers` view. |
| GET | `/FailedPayments` | `FailedPayments` view. |
| GET | `/BookingsByGenre` | `BookingsByGenre` view. |
| GET | `/ActiveScreens` | `ActiveScreens` view. |

### Lowercase compatibility aliases

`server.js` defines redirect aliases for:

- `/users -> /Users`
- `/bookings -> /Bookings`
- `/booked-seats -> /Booked_Seats`
- `/shows -> /Shows`
- `/seats -> /Seats`
- `/screens -> /Screens`
- `/reviews -> /Reviews`
- `/payments -> /Payments`
- `/movies -> /Movies`
- `/admins -> /Admins`

These use `307` redirects so the original method is preserved.

## Frontend Structure

### Legacy frontend: `frontend/`

This folder contains separate HTML and JavaScript files for each page. Most files call the backend directly with absolute URLs such as:

```js
fetch("http://localhost:3000/Movies")
```

Common page groups:

- Auth: `login.html`, `signup.html`
- Customer flow: `movies.html`, `select_show.html`, `select_seat.html`, `payment.html`, `payments.html`, `invoice.html`
- Admin dashboards: `admin_dashboard.html`, `dashboard_customer.html`
- Admin CRUD: `users.html`, `theaters.html`, `screens.html`, `seats.html`, `shows.html`, `bookings.html`, `payments.html`, `admins.html`, `reviews.html`, `admin_movies.html`
- Reports: `toprated.html`, `top5rated.html`, `top10rated.html`, `successfulpayments.html`, `pendingpayments.html`, `failedpayments.html`, `highestgrossingmovies.html`, and related pages

### React client: `client/`

The React app is now the primary frontend router and renders native React pages instead of legacy iframes.

Key files:

- `client/src/App.jsx`: Registers native React routes and role-protected admin/customer screens.
- `client/src/services/api.js`: Shared `fetch` wrapper that parses JSON and throws errors for non-2xx responses.
- `client/src/services/auth.js`: Login/signup helpers.
- `client/src/services/resources.js`: Generic resource CRUD API wrapper.
- `client/src/hooks/useCrudResource.js`: React Query wrapper for generic CRUD screens.
- `client/src/config/crudConfigs.js`: Field configuration for resource forms.
- `client/src/config/reports.js`: Report route metadata.
- `client/vite.config.js`: Dev proxy to the Express backend on port `3000`.

Important note: the legacy `frontend/` directory has not been deleted yet. It remains useful for comparison while the React version is validated, but normal routes such as `/login`, `/movies`, `/payment`, and `/reports/:reportKey` now render through React.

## Backend Structure

### `server.js`

`server.js` is a single large Express file that contains:

- middleware setup
- static frontend serving
- database configuration
- CRUD endpoints
- report endpoints
- authentication routes
- booking/payment transaction route
- lowercase route aliases
- error handler
- SPA fallback
- server startup and retry-on-port-in-use logic

The server chooses SQL Server auth mode from `DB_AUTH_MODE`:

- `windows`: uses `mssql/msnodesqlv8` with a trusted connection string
- anything else: uses `mssql` with `DB_USER` and `DB_PASSWORD`

### `scripts/db-test.js`

Small connectivity script that loads `.env`, connects to SQL Server, and prints:

- current database name
- SQL login/system user

Use it to debug connection problems before starting the whole app.

## Project Structure

```text
tickettf2/
  .env.example
  package.json
  package-lock.json
  server.js
  README.md
  client/
    package.json
    vite.config.js
    index.html
    src/
      App.jsx
      main.jsx
      styles.css
      components/
        CrudPage.jsx
      config/
        crudConfigs.js
        reports.js
        routes.js
      context/
        AuthContext.jsx
      hooks/
        useCrudResource.js
      layouts/
        AppLayout.jsx
      pages/
        AdminDashboardPage.jsx
        CrudModulePage.jsx
        CustomerDashboardPage.jsx
        InvoicePage.jsx
        LoginPage.jsx
        MoviesPage.jsx
        MovieReviewsPage.jsx
        PaymentPage.jsx
        RecommendShowsPage.jsx
        ReportPage.jsx
        SelectSeatPage.jsx
        SelectShowPage.jsx
        SignupPage.jsx
      routes/
        ProtectedRoute.jsx
        PublicRoute.jsx
      services/
        api.js
        auth.js
```

## Feature Flow Details

### User Management

#### What it does
- Supports registration and login.
- Stores users with roles: `admin` and `customer`.
- Tracks wallet balance for customers.
- Customers can submit movie reviews and ratings.

#### Files involved
- Frontend: `client/src/pages/SignupPage.jsx`, `client/src/pages/LoginPage.jsx`, `client/src/services/auth.js`
- Authentication state: `client/src/context/AuthContext.jsx`
- Route protection: `client/src/routes/ProtectedRoute.jsx`, `client/src/App.jsx`
- Backend: `server.js` routes `/Users` and `/auth/login`

#### Data flow
- Registration: the browser form in `SignupPage.jsx` sends POST `/Users` through `signupUser()` in `client/src/services/auth.js`.
- The backend `server.js` validates and inserts the record into the `Users` table.
- Login: `LoginPage.jsx` sends POST `/auth/login` through `loginWithUsers()` in `client/src/services/auth.js`.
- `server.js` validates credentials against `Users` and returns the authenticated user object.
- The client stores `loggedInUserId`, `loggedInUserRole`, and `loggedInUserName` in localStorage and keeps role state in `AuthContext`.
- Protected routes in `App.jsx` use `ProtectedRoute.jsx` to redirect unauthenticated users or block users without the required role.

### Movie Management

#### What it does
- Stores movie metadata such as title, genre, duration, release date, rating, description, poster URL, and trailer URL.
- Supports read operations for customers and full CRUD operations for admins.

#### Files involved
- Customer movie browsing: `client/src/pages/MoviesPage.jsx`
- Admin management: `client/src/pages/CrudModulePage.jsx`, `client/src/config/crudConfigs.js`
- Backend: `server.js` routes `/Movies`

#### Data flow
- Customer lists movies in `MoviesPage.jsx` by calling `apiRequest('/Movies')`.
- `server.js` executes `SELECT * FROM Movies` and returns the movie catalog.
- Admin create/update/delete requests from `CrudModulePage.jsx` map into the same `/Movies` endpoints in `server.js`.
- Admin changes are written directly to the `Movies` table.

### Theater & Seat Management

#### What it does
- Manages theaters, screens, and seat arrangements.
- Exposes real-time availability for seats and booked showtimes.
- Tracks seat pricing and seat type by screen.

#### Files involved
- Seat selection UI: `client/src/pages/SelectSeatPage.jsx`
- Show selection UI: `client/src/pages/SelectShowPage.jsx`
- Admin CRUD: `CrudModulePage.jsx` for `theaters`, `screens`, and `seats` via `crudConfigs.js`
- Backend: `server.js` endpoints `/theaters`, `/Screens`, `/Seats`, `/Seats/ByScreen/:screen_id`, `/Seats/Available`, `/ShowsByMovie/:id`, `/Shows/:showId/booked-seats`

#### Data flow
- `SelectShowPage.jsx` loads shows for the selected movie from GET `/ShowsByMovie/:movieId`.
- When the user reaches seat selection, `SelectSeatPage.jsx` fetches seat definitions from `/Seats/ByScreen/:screen_id` and booked seat IDs from `/Shows/:showId/booked-seats`.
- The UI marks already booked seats as disabled so customers cannot choose them.
- The backend returns seat data from the `Seats` table and booked seat IDs from the `Booked_Seats` table.
- `/Seats/Available?screen_id=&show_id=` also provides real-time unbooked seats for a screen and show.

### Ticket Booking System

#### What it does
- Lets users select a movie, showtime, and seats.
- Confirms bookings with a unique booking ID and transaction ID.
- Prevents selecting seats that are already reserved for the same show.

#### Files involved
- Booking flow: `client/src/pages/MoviesPage.jsx`, `client/src/pages/SelectShowPage.jsx`, `client/src/pages/SelectSeatPage.jsx`, `client/src/pages/PaymentPage.jsx`, `client/src/pages/InvoicePage.jsx`
- Backend: `server.js` route POST `/Bookings`, payment endpoints, and the stored procedure `sp_BookTickets`
- Database stored procedure: `database/add-booking-transaction-fixed.sql`

#### Data flow
- `MoviesPage.jsx` saves `selectedMovieId` and navigates to `SelectShowPage.jsx`.
- `SelectShowPage.jsx` saves `selectedShowId`, `selectedScreenId`, and `selectedTheaterId`.
- `SelectSeatPage.jsx` saves selected seat IDs in localStorage and moves the user to `PaymentPage.jsx`.
- `PaymentPage.jsx` posts the booking payload to `/Bookings` using `apiRequest()`.
- `server.js` calls the SQL stored procedure `sp_BookTickets` with `@UserId`, `@ShowId`, `@SeatList`, `@PaymentMethod`, and `@TransactionId`.
- If booking succeeds, the backend returns a `booking_id` and `total_price`.
- The client stores `latestBookingId`, `transactionId`, `paymentMethod`, and `totalPaid`, then navigates to `InvoicePage.jsx`.

#### How conflict handling works today
- The backend stored procedure checks show availability and decrements `Shows.available_seats` in the same transaction.
- Booked seats are inserted into `Booked_Seats` for the exact show, preventing the same seat from being reserved twice for that show.
- `SelectSeatPage.jsx` also prevents the customer from clicking seats already returned by `/Shows/:showId/booked-seats`.
- This design handles overlap at the same show and prevents duplicate seat allocation.

> Note: the current implementation focuses on same-show availability and does not yet enforce cross-show timing conflicts for a user’s existing bookings.

### Admin Dashboard & Reporting

#### What it does
- Admins can manage users, movies, theaters, screens, seats, shows, bookings, payments, admins, and reviews.
- Provides analytics and reporting pages for ticket sales and booking performance.
- Supports daily and historical summary views.

#### Files involved
- Admin dashboard: `client/src/pages/AdminDashboardPage.jsx`, `client/src/pages/CrudModulePage.jsx`, `client/src/pages/ReportPage.jsx`
- Report configuration: `client/src/config/reports.js`
- Admin route registration: `client/src/App.jsx`
- Backend report endpoints: `server.js` routes such as `/BookingsByGenre`, `/ActiveScreens`, `/MostPopularMovies`, `/HighestGrossingMovies`, `/PendingPayments`, `/FailedPayments`, `/SuccessfulPayments`, and more

#### Data flow
- Admin pages in React call the backend view endpoints via `apiRequest()`.
- Most analytics endpoints are backed by SQL views created in `database/ticketwaala.sql`.
- The admin dashboard renders results from these endpoints and allows data-driven decisions.
- Admin CRUD pages use `CrudModulePage.jsx` with `crudConfigs.js` to submit requests to the relevant `/Users`, `/Movies`, `/Shows`, `/Seats`, and other endpoints.

### Transactional Booking and Cancellation

#### Atomic booking
- Booking is handled by `sp_BookTickets` in `database/add-booking-transaction-fixed.sql`.
- The procedure performs all booking steps in one SQL transaction:
  1. validates show availability with locks,
  2. computes total seat price,
  3. inserts a `Bookings` row,
  4. inserts one `Booked_Seats` row per seat,
  5. inserts a `Payments` row,
  6. updates `Bookings.payment_status` to `Success`,
  7. updates `Shows.available_seats`.
- This prevents partial state such as a booking without payments or seats.

#### Cancellation and refund
- The front-end cancel button is in `client/src/pages/InvoicePage.jsx`.
- It sends POST `/Bookings/:booking_id/cancel` with `{ user_id }`.
- Backend `server.js` calls stored procedure `sp_CancelBooking` from `database/sp_cancel_booking.sql`.
- `sp_CancelBooking` runs in one transaction and performs:
  - user booking validation,
  - deletion of `Payments`, `Booked_Seats`, and `Bookings`,
  - refund of full booking amount to `Users.wallet_balance`,
  - restoration of `Shows.available_seats`.
- The response includes `refund_amount` and `seat_count`.

### Smart Show Recommendation System

#### What it does
- Offers customers suggested showtimes for a selected movie.
- Helps users find the best upcoming show based on availability, rating, price, and schedule proximity.

#### Files involved
- Frontend recommendation page: `client/src/pages/RecommendShowsPage.jsx`
- Backend recommendation route: `server.js` GET `/Shows/Recommend/:movie_id`
- Stored procedure: `database/sp_recommend_shows.sql`

#### How it works
- When a customer clicks `Recommended Shows` in `MoviesPage.jsx`, the app navigates to `/recommend/:movieId`.
- `RecommendShowsPage.jsx` calls GET `/Shows/Recommend/:movieId`.
- `server.js` executes `sp_RecommendShows` and returns the top 5 shows for that movie.
- The page renders theater name, location, show time, price, available seats, and rating.
- Customers can book a recommended show directly from the recommendation page.

#### Recommendation score calculation
The stored procedure ranks shows using this formula:

- `available_seats * 0.4` — rewards showtimes with better availability.
- `m.rating * 5` — rewards higher-rated movies.
- `- s.price * 0.2` — penalizes expensive shows.
- `- (ABS(DATEDIFF(MINUTE, GETDATE(), s.show_time)) / 60.0)` — prefers shows closer to the current time.

The formula is:

```sql
(s.available_seats * 0.4) + (m.rating * 5) - (s.price * 0.2) - (ABS(DATEDIFF(MINUTE, GETDATE(), s.show_time)) / 60.0)
```

This returns the best upcoming shows by balancing capacity, rating, cost, and how soon the show starts.

#### Why this is unique
- It is a domain-specific ranking approach rather than a raw sorting by price or time.
- It helps customers discover the show with the best combination of:
  - available seats,
  - movie rating,
  - affordable pricing,
  - nearby showtime.

## Setup and Run
        resources.js
  database/
    ticketwaala.sql
    create_windows_user_for_ticketwaala.sql
    06_fix_ticketwaala_access.sql
  frontend/
    *.html
    *.js
    style.css
  scripts/
    db-test.js
```

There is also a `client/` directory at the repository root containing only a minimal `package-lock.json`; the working application client is `tickettf2/client/`.

## Environment Variables

Copy `.env.example` to `.env` and adjust for your SQL Server setup.

```env
PORT=3000

DB_AUTH_MODE=windows
DB_SERVER=localhost
DB_INSTANCE=SQLEXPRESS
DB_NAME=TicketWaala
DB_ODBC_DRIVER=ODBC Driver 17 for SQL Server

DB_USER=sa
DB_PASSWORD=1234
DB_TRUST_SERVER_CERTIFICATE=true
```

### Windows authentication

Use:

```env
DB_AUTH_MODE=windows
DB_SERVER=localhost
DB_INSTANCE=SQLEXPRESS
DB_NAME=TicketWaala
```

The app builds a trusted connection string similar to:

```text
Driver={ODBC Driver 17 for SQL Server};Server=localhost\SQLEXPRESS;Database=TicketWaala;Trusted_Connection=Yes;TrustServerCertificate=Yes;
```

### SQL authentication

Use:

```env
DB_AUTH_MODE=sql
DB_SERVER=localhost
DB_NAME=TicketWaala
DB_USER=sa
DB_PASSWORD=your_password
```

If using a port instead of a named instance:

```env
DB_PORT=1433
```

## Setup and Run

Run commands from `tickettf2/`.

### 1. Install backend dependencies

```bash
npm install
```

### 2. Install React client dependencies

```bash
npm --prefix client install
```

### 3. Create `.env`

```bash
copy .env.example .env
```

On PowerShell:

```powershell
Copy-Item .env.example .env
```

Then edit `.env` for your local SQL Server instance.

### 4. Create the database

Run `database/ticketwaala.sql` in SQL Server Management Studio or `sqlcmd`.

Example with `sqlcmd` and Windows auth:

```bash
sqlcmd -S localhost\SQLEXPRESS -E -i database\ticketwaala.sql
```

Example with SQL auth:

```bash
sqlcmd -S localhost -U sa -P your_password -i database\ticketwaala.sql
```

### 5. Test database connectivity

```bash
node scripts/db-test.js
```

Expected output shape:

```text
{ db_name: 'TicketWaala', login_name: '...' }
```

### 6. Start the backend

```bash
npm run start:dev
```

Backend URL:

```text
http://localhost:3000
```

### 7. Start the React dev server

In another terminal:

```bash
npm run client:dev
```

React dev URL:

```text
http://localhost:5173
```

Vite proxies API paths to `http://localhost:3000`.

### 8. Production-style build

```bash
npm run client:build
npm start
```

After building, Express serves `client/dist/` from the backend process.

## Database Setup

Primary schema file:

```text
database/ticketwaala.sql
```

This script:

1. Creates `TicketWaala` if it does not exist.
2. Drops existing project tables.
3. Recreates all core tables.
4. Inserts seed users, movies, theaters, screens, seats, shows, bookings, payments, and reviews.
5. Creates reporting views.
6. Creates stored procedures.
7. Runs simple smoke-check counts.

Important warning: the script is safe to rerun only for development/demo environments because it drops existing project tables.

## Testing and Health Checks

There is no real automated test suite yet.

Current available checks:

### Backend package test

```bash
npm test
```

Current behavior:

```text
Error: no test specified
```

### Database connection smoke test

```bash
node scripts/db-test.js
```

### HTTP database health endpoint

```bash
curl http://localhost:3000/health/db
```

Expected healthy response:

```json
{
  "ok": true,
  "database": "TicketWaala"
}
```

## Known Issues and Technical Debt

### Security issues

1. **Plain-text passwords**
   - User and admin passwords are stored as plain text.
   - Login compares plain-text password values directly.
   - Recommended fix: hash passwords with `bcrypt` or `argon2`.

2. **No session or token authentication**
   - The frontend stores user identity and role in `localStorage`.
   - The backend does not verify a token or session for protected actions.
   - A user can call admin endpoints directly if they know the URLs.

3. **Client-side role trust**
   - Role checks mostly happen in frontend code.
   - `localStorage.loggedInUserRole` can be changed manually in the browser.

4. **Overly broad CORS**
   - `app.use(cors())` allows requests from any origin.
   - Fine for development, not ideal for production.

5. **Sensitive defaults**
   - SQL auth defaults to `sa` / `1234` when env vars are missing.
   - This should be removed for production-like usage.

### API design issues

1. **Inconsistent route casing**
   - Examples: `/Users`, `/Movies`, `/Bookings`, but `/theaters` and `/shows`.
   - Lowercase aliases exist for some resources, but not the whole API.

2. **Duplicate routes**
   - `/Seats/ByScreen/:screen_id` is declared more than once.
   - `/Shows/:show_id/booked-seats` and `/Shows/:showId/booked-seats` both exist.

3. **Single huge server file**
   - `server.js` contains all routes and logic.
   - This makes route ownership, testing, and maintenance harder.

4. **Mixed business logic styles**
   - Some workflows use standalone CRUD routes.
   - Booking/payment has both an older multi-call flow and a newer transactional flow.

5. **Limited validation**
   - Some endpoints validate inputs, but many directly trust request body values.
   - Invalid IDs, missing fields, negative prices, and malformed dates can reach SQL queries.

6. **Error responses are inconsistent**
   - Different endpoints return different messages and status behavior for similar failures.

### Database issues

1. **Destructive bootstrap script**
   - `ticketwaala.sql` drops tables before recreating them.
   - Good for demos, dangerous for real data.

2. **Stored procedures are mostly unused**
   - Procedures exist, but Express mainly uses inline SQL.

3. **Potential status mismatch**
   - `Bookings.payment_status` supports `Completed`, while some routes use `Success`.
   - `Payments.payment_status` supports `Success`, `Failed`, and `Pending`.

4. **`available_seats` is not consistently maintained**
   - Booking seats does not reliably decrement `Shows.available_seats`.
   - Availability is mostly derived from `Booked_Seats`, making `available_seats` potentially stale.

5. **Limited cascade strategy**
   - Some deletes rely on manual cleanup in route code.
   - Foreign key constraints may block other deletes unless handled carefully.

### Frontend issues

1. **Legacy frontend still exists**
   - The main routes now render through React, but the old `frontend/` files are still present.
   - This increases repository size and can confuse future contributors until the old files are archived or removed.

2. **Hard-coded backend URLs in legacy scripts**
   - Many files call `http://localhost:3000/...` directly.
   - This complicates deployment to any other host or port.

3. **Heavy reliance on `localStorage`**
   - Page-to-page flow depends on browser storage keys.
   - Refreshes, stale keys, or manual edits can break or alter behavior.

4. **React auth helpers include an unsafe fallback**
   - `client/src/services/auth.js` falls back to fetching all users and matching credentials client-side if `/auth/login` fails.
   - That exposes password data through `/Users`.

5. **React migration still needs deeper UX validation**
   - Generic CRUD hooks/configs are now routed directly, but the customer booking flow still needs manual browser testing against real database data.

### Testing and maintainability issues

1. **No automated tests**
   - `npm test` is a placeholder.
   - There are no unit, integration, or endpoint tests.

2. **No lint/format scripts**
   - Code style is not automatically enforced.

3. **No migration tooling**
   - Database changes are managed by full bootstrap scripts instead of migrations.

4. **Encoding artifacts**
   - Some comments/log messages in `server.js` contain mojibake characters such as `âœ…`.

## Recommended Improvements

High-impact next steps:

1. Add password hashing and remove client-side credential fallback.
2. Add JWT or server sessions and backend authorization middleware.
3. Normalize API routes to lowercase REST names, keeping redirects temporarily.
4. Split `server.js` into modules:
   - `db/config.js`
   - `routes/users.js`
   - `routes/movies.js`
   - `routes/bookings.js`
   - `routes/reports.js`
   - `middleware/auth.js`
5. Make `/complete-booking` the only booking/payment path used by the UI.
6. Remove duplicate route declarations.
7. Replace hard-coded frontend URLs with relative paths.
8. Archive or remove legacy pages after the React flows are fully verified.
9. Add integration tests for:
   - registration
   - login
   - show lookup
   - seat availability
   - complete booking transaction
   - wallet insufficient balance
   - duplicate seat booking
10. Introduce database migrations instead of destructive bootstrap-only schema management.

## Quick Reference

Useful commands:

```bash
npm install
npm --prefix client install
node scripts/db-test.js
npm run start:dev
npm run client:dev
npm run client:build
npm start
```

Useful URLs:

```text
Backend: http://localhost:3000
React dev server: http://localhost:5173
Legacy frontend: http://localhost:3000/legacy/login.html
DB health: http://localhost:3000/health/db
```

Seed login examples from `database/ticketwaala.sql`:

```text
Customer: john@example.com / password123
Customer: jane@example.com / password456
Admin: admin@example.com / adminpass
```
