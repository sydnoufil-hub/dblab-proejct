import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { apiRequest } from "../services/api";

export default function PaymentPage() {
  const navigate = useNavigate();
  const [method, setMethod] = useState("Card");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedSeats = useMemo(() => JSON.parse(localStorage.getItem("selectedSeats") || "[]"), []);
  const showId = localStorage.getItem("selectedShowId");
  const userId = localStorage.getItem("loggedInUserId");
  const totalPrice = selectedSeats.reduce((sum, seat) => sum + Number(seat.price || 0), 0);
  const transactionId = useMemo(() => `TXN-${Math.floor(Math.random() * 1000000)}`, []);

  async function completePayment(e) {
    e.preventDefault();
    if (!selectedSeats.length || !showId || !userId) {
      setError("Missing booking data. Please restart booking.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/Bookings", {
        method: "POST",
        body: JSON.stringify({
          user_id: Number(userId),
          show_id: Number(showId),
          seat_ids: selectedSeats.map((s) => Number(s.seat_id)),
          payment_method: method,
          transaction_id: transactionId
        })
      });

      localStorage.setItem("latestBookingId", String(result.booking_id || ""));
      localStorage.setItem("transactionId", transactionId);
      localStorage.setItem("paymentMethod", method);
      localStorage.setItem("totalPaid", totalPrice.toFixed(2));
      localStorage.removeItem("selectedSeats");
      navigate("/invoice");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppLayout title="Payment">
      <form className="payment-container" onSubmit={completePayment}>
        <h2>Select Your Payment Method</h2>
        <div className="summary-box">
          <p><strong>Seats Selected:</strong> {selectedSeats.map((s) => s.seat_number).join(", ")}</p>
          <p><strong>Total Price:</strong> Rs. {totalPrice.toFixed(2)}</p>
        </div>
        <label>
          <span>Payment Method</span>
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="Card">Card</option>
            <option value="Wallet">Wallet</option>
          </select>
        </label>
        <label>
          <span>Transaction ID</span>
          <input value={transactionId} readOnly />
        </label>
        <button disabled={loading} type="submit">
          {loading ? "Processing..." : "Pay Now"}
        </button>
        {error ? <p className="error">{error}</p> : null}
      </form>
    </AppLayout>
  );
}
