import { useState } from "react";
import AppLayout from "../layouts/AppLayout";
import { apiRequest } from "../services/api";

export default function InvoicePage() {
  const userId = localStorage.getItem("loggedInUserId");
  const showId = localStorage.getItem("selectedShowId");
  const screenId = localStorage.getItem("selectedScreenId");
  const latestBookingId = localStorage.getItem("latestBookingId");
  const paymentMethod = localStorage.getItem("paymentMethod") || "";
  const transactionId = localStorage.getItem("transactionId") || "";
  const totalPaid = localStorage.getItem("totalPaid") || "0.00";
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  async function cancelBooking() {
    if (!latestBookingId || !userId) {
      setError("Missing booking information.");
      return;
    }

    const confirmed = window.confirm("Do you want to cancel this booking and receive a refund?");
    if (!confirmed) return;

    setIsCancelling(true);
    setError("");
    setStatusMessage("");

    try {
      const result = await apiRequest(`/Bookings/${latestBookingId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ user_id: Number(userId) })
      });

      localStorage.removeItem("latestBookingId");
      localStorage.removeItem("paymentMethod");
      localStorage.removeItem("transactionId");
      localStorage.removeItem("totalPaid");

      setStatusMessage(`Booking cancelled. Refunded Rs. ${result.refund_amount.toFixed(2)}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <AppLayout title="Invoice">
      <div className="panel auth-form">
        <h3>Booking Invoice</h3>
        <p>User ID: {userId}</p>
        <p>Show ID: {showId}</p>
        <p>Screen ID: {screenId}</p>
        <p>Total Paid: Rs. {totalPaid}</p>
        <p>Transaction ID: {transactionId}</p>
        <p>Payment Method: {paymentMethod}</p>
        {latestBookingId ? (
          <button disabled={isCancelling} onClick={cancelBooking} style={{ marginTop: '16px' }}>
            {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        ) : null}
        {statusMessage ? <p style={{ color: '#0f7a2a' }}>{statusMessage}</p> : null}
        {error ? <p style={{ color: '#c00' }}>{error}</p> : null}
      </div>
    </AppLayout>
  );
}
