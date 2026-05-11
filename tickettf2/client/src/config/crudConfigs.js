export const crudConfigs = {
  users: {
    title: "Users",
    idField: "user_id",
    resource: "users",
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", required: true },
      { key: "password", label: "Password", required: true, stripIfEmpty: true },
      { key: "phone_number", label: "Phone Number", required: true },
      { key: "role", label: "Role", required: true },
      { key: "wallet_balance", label: "Wallet Balance", type: "number", required: true },
      { key: "registered_at", label: "Registered At", type: "datetime-local", omitOnEdit: true, stripIfEmpty: true }
    ]
  },
  theaters: {
    title: "Theaters",
    idField: "theater_id",
    resource: "theaters",
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "location", label: "Location", required: true },
      { key: "total_screens", label: "Total Screens", type: "number", required: true },
      { key: "contact_info", label: "Contact Info", required: true }
    ]
  },
  screens: {
    title: "Screens",
    idField: "screen_id",
    resource: "screens",
    fields: [
      { key: "theater_id", label: "Theater ID", type: "number", required: true },
      { key: "screen_number", label: "Screen Number", type: "number", required: true },
      { key: "total_seats", label: "Total Seats", type: "number", required: true }
    ]
  },
  seats: {
    title: "Seats",
    idField: "seat_id",
    resource: "seats",
    columns: [
      { key: "theater_name", label: "Theater" },
      { key: "screen_number", label: "Screen" },
      { key: "seat_number", label: "Seat Number" },
      { key: "seat_type", label: "Seat Type" },
      { key: "price", label: "Price" }
    ],
    fields: [
      // virtual theater selector — not sent to server, used to filter screens
      { key: "theater_id", label: "Theater", type: "select", optionsResource: "theaters", optionLabelField: "name", optionValueField: "theater_id", virtual: true },
      { key: "screen_id", label: "Screen", type: "select", optionsResource: "screens", optionLabelField: "screen_number", optionValueField: "screen_id", optionsFilterBy: { sourceField: "theater_id", paramName: "theater_id" }, required: true },
      { key: "seat_number", label: "Seat Number", required: true },
      { key: "seat_type", label: "Seat Type", required: true },
      { key: "price", label: "Price", type: "number", required: true }
    ]
  },
  shows: {
    title: "Shows",
    idField: "show_id",
    resource: "shows",
    fields: [
      {
        key: "movie_id",
        label: "Movie",
        type: "select",
        required: true,
        optionsResource: "movies",
        optionLabelField: "title",
        optionValueField: "movie_id"
      },
      { key: "theater_id", label: "Theater ID", type: "number", required: true },
      { key: "screen_id", label: "Screen ID", type: "number", required: true },
      { key: "show_time", label: "Show Time", type: "datetime-local", required: true },
      { key: "available_seats", label: "Available Seats", type: "number", required: true },
      { key: "price", label: "Price", type: "number", required: true }
    ]
  },
  movies: {
    title: "Movies",
    idField: "movie_id",
    resource: "movies",
    fields: [
      { key: "title", label: "Title", required: true },
      { key: "genre", label: "Genre", required: true },
      { key: "duration", label: "Duration", type: "number", required: true },
      { key: "language", label: "Language", required: true },
      { key: "release_date", label: "Release Date", type: "date", required: true },
      { key: "rating", label: "Rating", type: "number", required: true },
      { key: "description", label: "Description", required: true },
      { key: "poster_url", label: "Poster URL", required: true },
      { key: "trailer_url", label: "Trailer URL", required: true }
    ]
  },
  bookings: {
    title: "Bookings",
    idField: "booking_id",
    resource: "bookings",
    fields: [
      { key: "user_id", label: "User ID", type: "number", required: true },
      { key: "show_id", label: "Show ID", type: "number", required: true },
      { key: "total_price", label: "Total Price", type: "number", required: true },
      { key: "payment_status", label: "Payment Status", required: true }
    ]
  },
  payments: {
    title: "Payments",
    idField: "payment_id",
    resource: "payments",
    fields: [
      { key: "booking_id", label: "Booking ID", type: "number", required: true },
      { key: "user_id", label: "User ID", type: "number", required: true },
      { key: "amount", label: "Amount", type: "number", required: true },
      {
        key: "payment_method",
        label: "Method",
        type: "select",
        required: true,
        staticOptions: [
          { label: "Card", value: "Card" },
          { label: "Wallet", value: "Wallet" }
        ]
      },
      {
        key: "transaction_id",
        label: "Transaction ID",
        required: true,
        validate: "unique-transaction-id"
      },
      { key: "payment_status", label: "Status", required: true }
    ]
  },
  admins: {
    title: "Admins",
    idField: "admin_id",
    resource: "admins",
    fields: [
      { key: "admin_id", label: "Admin ID", type: "number", required: true, omitOnEdit: true },
      { key: "username", label: "Username", required: true },
      { key: "password", label: "Password", required: true }
    ]
  },
  reviews: {
    title: "Reviews",
    idField: "review_id",
    resource: "reviews",
    fields: [
      { key: "user_id", label: "User ID", type: "number", required: true, omitOnEdit: true },
      { key: "movie_id", label: "Movie ID", type: "number", required: true, omitOnEdit: true },
      { key: "rating", label: "Rating", type: "number", required: true },
      { key: "review_text", label: "Review Text", required: true }
    ]
  }
};
