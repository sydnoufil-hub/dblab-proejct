import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { apiRequest } from "../services/api";

export default function SelectSeatPage() {
  const navigate = useNavigate();
  const showId = localStorage.getItem("selectedShowId");
  const screenId = localStorage.getItem("selectedScreenId");
  const [rows, setRows] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!showId || !screenId) {
      return;
    }

    Promise.all([apiRequest(`/Seats/ByScreen/${screenId}`), apiRequest(`/Shows/${showId}/booked-seats`)])
      .then(([seats, bookedIds]) => {
        const blocked = new Set(bookedIds || []);
        const normalized = (seats || []).map((seat) => ({ ...seat, isBooked: blocked.has(seat.seat_id) }));
        setRows(normalized);
      })
      .catch((err) => setError(err.message));
  }, [navigate, screenId, showId]);

  function toggleSelect(id) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function proceedToPayment() {
    const selected = rows.filter((seat) => selectedIds.includes(seat.seat_id));
    if (!selected.length) return;
    localStorage.setItem("selectedSeats", JSON.stringify(selected));
    navigate("/payment");
  }

  return (
    <AppLayout title="Select Seats">
      {!showId || !screenId ? (
        <div className="panel" style={{ marginBottom: 16 }}>
          <p className="error" style={{ marginTop: 0 }}>
            No show selected yet. Choose a show first, then come back here to pick seats.
          </p>
          <button onClick={() => navigate("/select_show")}>Go to Select Show</button>
        </div>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Choose</th>
              <th>Seat ID</th>
              <th>Seat Number</th>
              <th>Type</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((seat) => (
              <tr key={seat.seat_id} style={{ opacity: seat.isBooked ? 0.5 : 1 }}>
                <td>
                  <input
                    type="checkbox"
                    disabled={seat.isBooked}
                    checked={selectedIds.includes(seat.seat_id)}
                    onChange={() => toggleSelect(seat.seat_id)}
                  />
                </td>
                <td>{seat.seat_id}</td>
                <td>{seat.seat_number}</td>
                <td>{seat.seat_type}</td>
                <td>{seat.price}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="actions" style={{ marginTop: 12 }}>
          <button onClick={proceedToPayment}>Continue to Payment</button>
        </div>
      </div>
    </AppLayout>
  );
}
