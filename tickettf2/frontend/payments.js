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
    const res = await fetch("http://localhost:3000/complete-booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        show_id: showId,
        seat_ids: seatIds,
        seat_data: seatsToStore,
        total_price: totalPrice,
        payment_method: paymentMethod,
        transaction_id: transactionId,
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      alert("Payment saving failed: " + (result.error || "Unknown error"));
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
