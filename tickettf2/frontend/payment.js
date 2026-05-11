const selectedSeats = JSON.parse(localStorage.getItem("selectedSeats"));
const showId = localStorage.getItem("selectedShowId");
const screenId = localStorage.getItem("selectedScreenId");
const userId = localStorage.getItem("loggedInUserId");

if (!selectedSeats || !showId || !screenId || !userId) {
  alert("Missing booking data. Please go back and select again.");
  window.location.href = "movies.html";
}

const seatListSpan = document.getElementById("seatList");
const totalPriceSpan = document.getElementById("totalPrice");

let totalPrice = 0;
let seatsToStore = [];
let seatIds = [];
let seatNumbers = [];

selectedSeats.forEach((seat) => {
  seatListSpan.innerText += seat.seat_number + ", ";
  seatNumbers.push(seat.seat_number);
  totalPrice += parseFloat(seat.price);
  seatsToStore.push({ seat_id: seat.seat_id, seat_number: seat.seat_number });
  seatIds.push(seat.seat_id);
});

totalPriceSpan.innerText = totalPrice.toFixed(2);
document.getElementById("transaction_id").value = "TXN-" + Math.floor(Math.random() * 1000000);

document.getElementById("paymentForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const paymentMethod = document.getElementById("payment_method").value;
  const transactionId = document.getElementById("transaction_id").value;

  if (!paymentMethod || !transactionId) {
    alert("Please complete all fields.");
    return;
  }

  try {
    // ✅ Step 1: Book the show (no seats field)
    const bookingRes = await fetch("http://localhost:3000/Bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        show_id: showId,
        total_price: totalPrice,
        payment_status: "Success"
      }),
    });

    const bookingData = await bookingRes.json();
    const bookingId = bookingData.booking_id;

    if (!bookingId) {
      alert("Booking failed. Please try again.");
      return;
    }

    // ✅ Step 2: Store booked seats
    const seatRes = await fetch("http://localhost:3000/Booked_Seats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        booking_id: bookingId,
        seat_ids: seatIds,
        show_id: showId,
      }),
    });

    if (!seatRes.ok) {
      const err = await seatRes.json();
      alert("Seat booking failed: " + (err.error || "unknown error"));
      return;
    }

    // ✅ Step 3: Save payment
    const paymentRes = await fetch("http://localhost:3000/Payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        booking_id: bookingId,
        user_id: userId,
        amount: totalPrice,
        payment_method: paymentMethod,
        transaction_id: transactionId,
        payment_status: "Success"
      }),
    });

    if (!paymentRes.ok) {
      const err = await paymentRes.json();
      alert("Payment saving failed: " + (err.error || "unknown error"));
      return;
    }

    // ✅ Store for invoice display
    localStorage.setItem("transactionId", transactionId);
    localStorage.setItem("paymentMethod", paymentMethod);
    localStorage.setItem("totalPaid", totalPrice.toFixed(2));
    localStorage.setItem("bookedSeats", seatNumbers.join(", "));
    localStorage.setItem("screenId", screenId);
    localStorage.setItem("showId", showId);
    localStorage.setItem("userId", userId);

    alert("🎉 Booking and Payment Successful!");
    window.location.href = "invoice.html";

  } catch (err) {
    console.error("❌ Payment error:", err);
    alert("Something went wrong. Please try again.");
  }
});
