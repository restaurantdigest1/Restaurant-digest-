
document.addEventListener("DOMContentLoaded", async () => {
  const config = window.RESTAURANT_DIGEST_CONFIG;

  const status = document.getElementById("status");
  const restaurantContainer = document.getElementById("restaurants");
  const searchInput = document.getElementById("search");
  const citySelect = document.getElementById("city");
  const yearElement = document.getElementById("year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  if (!config || !window.supabase) {
    status.textContent = "Website connection is not configured.";
    return;
  }

  const db = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey
  );

  let restaurants = [];

  function formatRank(rank) {
    return String(rank).padStart(3, "0");
  }

  function showRestaurants() {
    const search = searchInput.value.trim().toLowerCase();
    const selectedCity = citySelect.value;

    const filtered = restaurants.filter(restaurant => {
      const matchesSearch =
        (restaurant.name || "").toLowerCase().includes(search) ||
        (restaurant.city || "").toLowerCase().includes(search) ||
        (restaurant.description || "").toLowerCase().includes(search) ||
        (restaurant.cuisine_type || "").toLowerCase().includes(search);

      const matchesCity =
        !selectedCity || restaurant.city === selectedCity;

      return matchesSearch && matchesCity;
    });

    restaurantContainer.innerHTML = "";

    if (filtered.length === 0) {
      status.textContent = "No matching restaurants found.";
      return;
    }

    status.textContent =
      "Showing " + filtered.length + " restaurant" +
      (filtered.length === 1 ? "" : "s") + ".";

    filtered.forEach(restaurant => {
      const card = document.createElement("article");
      card.className = "restaurant-card";

      if (restaurant.photo_url) {
        try {
          const photoURL = new URL(restaurant.photo_url);

          if (photoURL.protocol === "https:" || photoURL.protocol === "http:") {
            const image = document.createElement("img");
            image.className = "restaurant-photo";
            image.src = photoURL.href;
            image.alt = restaurant.name + " restaurant";
            image.loading = "lazy";

            image.onerror = () => image.remove();

            card.appendChild(image);
          }
        } catch (error) {
          console.warn("Invalid restaurant photo URL:", restaurant.name);
        }
      }

      const rank = document.createElement("span");
      rank.className = "restaurant-rank";
      rank.textContent = formatRank(restaurant.rank_number);

      const name = document.createElement("h3");
      name.textContent = restaurant.name || "Restaurant";

      const location = document.createElement("p");
      location.className = "restaurant-location";
      location.textContent = restaurant.city || "Rwanda";

      const cuisine = document.createElement("p");
      cuisine.className = "restaurant-cuisine";
      cuisine.textContent = restaurant.cuisine_type
        ? "Cuisine · " + restaurant.cuisine_type
        : "";

      const address = document.createElement("p");
      address.className = "restaurant-address";
      address.textContent = restaurant.address || "";

      const description = document.createElement("p");
      description.className = "restaurant-description";
      description.textContent = restaurant.description || "";

      card.append(
        rank,
        name,
        location,
        cuisine,
        address,
        description
      );

      restaurantContainer.appendChild(card);
    });
  }

  try {
    status.textContent = "Loading restaurants...";

    const { data, error } = await db
      .from("restaurants")
      .select(
        "id,name,city,address,description,rank_number,country_code,cuisine_type,photo_url"
      )
      .eq("country_code", "RW")
      .eq("is_published", true)
      .not("rank_number", "is", null)
      .order("rank_number", { ascending: true });

    if (error) throw error;

    restaurants = data || [];

    const cities = [
      ...new Set(
        restaurants
          .map(item => item.city)
          .filter(Boolean)
      )
    ].sort();

    cities.forEach(city => {
      const option = document.createElement("option");
      option.value = city;
      option.textContent = city;
      citySelect.appendChild(option);
    });

    showRestaurants();

    searchInput.addEventListener("input", showRestaurants);
    citySelect.addEventListener("change", showRestaurants);

  } catch (error) {
    console.error("Restaurant loading error:", error);
    status.textContent =
      "Could not load restaurants: " + error.message;
  }
});
