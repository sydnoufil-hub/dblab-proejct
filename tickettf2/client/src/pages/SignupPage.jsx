import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signupUser } from "../services/auth";

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone_number: "",
    role: "Customer",
    wallet_balance: 0
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = String(form.name || "").trim();
    const trimmedEmail = String(form.email || "").trim();
    const trimmedPassword = String(form.password || "").trim();
    const trimmedPhone = String(form.phone_number || "").trim();

    if (!trimmedName || !trimmedEmail || !trimmedPassword || !trimmedPhone) {
      const message = "Kindly fill credentials.";
      setError(message);
      alert(message);
      return;
    }

    if (trimmedPassword.length < 8) {
      const message = "Password should be of 8 digits.";
      setError(message);
      alert(message);
      return;
    }

    setLoading(true);
    setError("");
    try {
      await signupUser({
        ...form,
        name: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword,
        phone_number: trimmedPhone,
        wallet_balance: Number(form.wallet_balance || 0),
        registered_at: new Date().toISOString()
      });
      navigate("/login");
    } catch (err) {
      const duplicateMessage = "Credentials already in use. Please use something else.";
      const message = String(err?.message || "").toLowerCase().includes("already") ? duplicateMessage : err.message;
      setError(message);
      alert(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="panel auth-form" onSubmit={handleSubmit}>
        <h2>Create Account</h2>
        {[
          ["name", "Name"],
          ["email", "Email"],
          ["password", "Password"],
          ["phone_number", "Phone Number"]
        ].map(([key, label]) => (
          <label key={key}>
            <span>{label}</span>
            <input
              type={key === "email" ? "email" : key === "password" ? "password" : "text"}
              required
              minLength={key === "password" ? 8 : undefined}
              value={form[key]}
              onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
            />
          </label>
        ))}
        <label>
          <span>Opening Wallet Balance</span>
          <input
            type="number"
            value={form.wallet_balance}
            onChange={(e) => setForm((prev) => ({ ...prev, wallet_balance: e.target.value }))}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Sign Up"}
        </button>
        {error ? <p className="error">{error}</p> : null}
        <p>
          Already registered? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}
