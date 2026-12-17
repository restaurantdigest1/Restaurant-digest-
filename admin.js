
document.addEventListener("DOMContentLoaded", async () => {
  const config = window.RESTAURANT_DIGEST_CONFIG;
  const loginPanel = document.getElementById("login-panel");
  const dashboard = document.getElementById("dashboard");
  const loginForm = document.getElementById("login-form");
  const loginMessage = document.getElementById("login-message");
  const restaurantForm = document.getElementById("restaurant-form");
  const saveMessage = document.getElementById("save-message");
  const adminList = document.getElementById("admin-list");

  if (!config || !window.supabase) {
    loginMessage.textContent = "Website configuration is missing. Please set up config.js.";
    return;
  }

  const db = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey
  );

  async function loadRestaurants() {
    adminList.textContent = "Loading listings...";

    const { data, error } = await db
      .from("restaurants")
      .select("id,name,city,evaluation_status,is_published")
      .order("created_at", { ascending: false });

    if (error) {
      adminList.textContent = "Could not load listings: " + error.message;
      return;
    }

    adminList.innerHTML = "";

    if (!data || data.length === 0) {
      adminList.textContent = "No restaurant listings yet.";
      return;
    }

    data.forEach(restaurant => {
      const item = document.createElement("div");
      item.className = "panel";

      const name = document.createElement("h3");
      name.textContent = restaurant.name;

      const details = document.createElement("p");
      details.textContent =
        (restaurant.city || "City not listed") +
        " · " +
        restaurant.evaluation_status +
        (restaurant.is_published ? " · Published" : " · Not published");

      item.append(name, details);
      adminList.appendChild(item);
    });
  }

  async function showDashboard(user) {
    const { data: admin, error } = await db
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      loginMessage.textContent = "Admin check failed: " + error.message;
      return;
    }

    if (!admin) {
      await db.auth.signOut();
      loginMessage.textContent =
        "Admin record not found. Signed-in account ID: " + user.id;
      return;
    }

    loginPanel.classList.add("hidden");
    dashboard.classList.remove("hidden");
    await loadRestaurants();
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    loginMessage.textContent = "Signing in...";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      loginMessage.textContent = "Sign-in failed: " + error.message;
      return;
    }

    await showDashboard(data.user);
  });

  document.getElementById("logout").addEventListener("click", async () => {
    await db.auth.signOut();
    dashboard.classList.add("hidden");
    loginPanel.classList.remove("hidden");
    loginMessage.textContent = "You have signed out.";
  });

  restaurantForm.addEventListener("submit", async event => {
    event.preventDefault();
    saveMessage.textContent = "Saving pending listing...";

    const restaurant = {
      name: document.getElementById("r-name").value.trim(),
      slug: document.getElementById("r-slug").value.trim(),
      city: document.getElementById("r-city").value.trim(),
      address: document.getElementById("r-address").value.trim(),
      description: document.getElementById("r-description").value.trim(),
      evaluation_status: "pending",
      is_published: false
    };

    if (!restaurant.name || !restaurant.slug) {
      saveMessage.textContent = "Restaurant name and URL slug are required.";
      return;
    }

    const { error } = await db
      .from("restaurants")
      .insert(restaurant);

    if (error) {
      saveMessage.textContent = "Could not save: " + error.message;
      return;
    }

    saveMessage.textContent =
      "Saved successfully as a pending listing. It is not published or ranked.";

    restaurantForm.reset();
    await loadRestaurants();
  });

  const { data } = await db.auth.getSession();

  if (data.session) {
    await showDashboard(data.session.user);
  }
});
