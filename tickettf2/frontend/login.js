document.getElementById("loginForm").addEventListener("submit", async function(e) {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  try {
    const response = await fetch("http://localhost:3000/Users");
    const users = await response.json();

    const user = users.find(u =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.password === password
    );

    if (!user) {
      alert("Invalid email or password.");
      return;
    }

    // Save to localStorage
    localStorage.setItem("loggedInUserId", user.user_id);
    localStorage.setItem("loggedInUserRole", user.role.toLowerCase());
    localStorage.setItem("loggedInUserName", user.name);

    // Redirect based on role
    if (user.role.toLowerCase() === "admin") {
      window.location.href = "admin_dashboard.html";
    } else {
      window.location.href = "dashboard_customer.html";
    }

  } catch (err) {
    console.error("Login error:", err);
    alert("Login failed. Try again.");
  }
});
