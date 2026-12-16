document.addEventListener("DOMContentLoaded", async () => {
  const status = document.getElementById("status");
  const container = document.getElementById("restaurants");
  const search = document.getElementById("search");
  const cityFilter = document.getElementById("city");

  document.getElementById("year").textContent =
    new Date().getFullYear();

  const config = window.RESTAURANT_DIGEST_CONFIG;

  if (!config || !config.supabaseUrl ||
      !config.supabasePublishableKey ||
      !window.supabase) {
    status.textContent = "Website configuration is not ready yet.";
    return;
  }

  const db = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey
  );

  let restaurants = [];

  function safe(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function displayRestaurants() {
    const term = search.value.toLowerCase();
    const city = cityFilter.value;

    const filtered = restaurants.filter(r =>
      (r.name || "").toLowerCase().includes(term) ||
      (r.city || "").toLowerCase().includes(term)
    ).filter(r => !city || r.city === city);

    container.innerHTML = "";

    if (!filtered.length) {
      status.textContent = restaurants.length
        ? "No matching restaurants found."
        : "No restaurants have been published yet.";
      return;
    }

    status.textContent = `${filtered.length} restaurant(s)`;

    filtered.forEach(r => {
      const card = document.createElement("article");
      card.className = "restaurant-card";

      const score = r.evaluation_status === "published" &&
        r.total_score !== null
        ? `<div class="card-foot"><strong>${safe(r.total_score)}</strong> <small>/ 100 EDITORIAL SCORE</small></div>`
        : "";

      card.innerHTML = `
        <div class="card-art">
          <span>RESTAURANT DIGEST</span>
          <b>RD</b>
        </div>
        <div class="card-content">
          <p class="eyebrow">${safe(r.city || "Location not listed")}</p>
          <h3>${safe(r.name)}</h3>
          <p>${safe(r.description || "Discover this restaurant.")}</p>
          ${r.address ? `<p>${safe(r.address)}</p>` : ""}
          ${score}
        </div>
      `;

      container.appendChild(card);
    });
  }

  status.textContent = "Loading restaurants...";

  const { data, error } = await db
    .from("restaurants")
    .select("id,name,slug,description,city,address,total_score,evaluation_status")
    .eq("is_published", true)
    .order("total_score", { ascending: false });

  if (error) {
    status.textContent = "Unable to load restaurants. Please try again later.";
    return;
  }

  restaurants = data || [];

  const cities = [...new Set(
    restaurants.map(r => r.city).filter(Boolean)
  )].sort();

  cities.forEach(city => {
    const option = document.createElement("option");
    option.value = city;
    option.textContent = city;
    cityFilter.appendChild(option);
  });

  search.addEventListener("input", displayRestaurants);
  cityFilter.addEventListener("change", displayRestaurants);

  displayRestaurants();
});
