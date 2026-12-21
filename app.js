.addEventListener("DOMContentLoaded", () => {
  const config = window.RESTAURANT_DIGEST_CONFIG;
  const loginPanel = document.getElementById("login-panel");
  const dashboard = document.getElementById("dashboard");
  const loginForm = document.getElementById("login-form");
  const loginMessage = document.getElementById("login-message");
  const restaurantForm = document.getElementById("restaurant-form");
  const saveMessage = document.getElementById("save-message");
  const adminList = document.getElementById("admin-list");
  const logoutButton = document.getElementById("logout");

  if (!config || !window.supabase) {
    loginMessage.textContent =
      "Website 

  function calculateWeightedScore(ratings) {
    const total = ratingFields.reduce((sum, field) => {
      return sum + (ratings[field.key] / 4) * field.weight;
    }, 0);

    return Math.round(total);
  }

  async function changePublication(restaurant, publish, button) {
    button.disabled = true;
    button.textContent = publish ? "Publishing..." : "Unpublishing...";

    try {
      const { data, error } = await withTimeout(
        db.from("restaurants")
          .update({ 
