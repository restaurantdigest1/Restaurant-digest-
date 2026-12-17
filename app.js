document.addEventListener("DOMContentLoaded", async () => {
  const config = window.RESTAURANT_DIGEST_CONFIG;
  const grid = document.getElementById("restaurant-grid");
  const search = document.getElementById("search");
  const city = document.getElementById("city");
  const year = document.getElementById("year");

  if (year) year.textContent = new Date().getFullYear();

  function showMessage(title, message) {
    grid.replaceChildren();
    const box = document.createElement("div");
    box.className = "empty-state";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    box.append(heading, paragraph);
    grid.appendChild(box);
  }

  if (!config || !window.supabase) {
    showMessage("Website setup incomplete.", "The Supabase connection settings could not be loaded.");
    return;
  }

  const db = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey
  );

  showMessage("Loading restaurants…", "Please wait.");

  const { data, error } = await db
    .from("restaurants")
    .select("id,name,city,address,description,is_published")
    .eq("is_published", true)
    .order("name", { ascending: true });

  if (error) {
    showMessage("We couldn't load the directory.", "Database message: " + error.message);
    return;
  }

  const published = Array.isArray(data) ? data : [];
  [...new Set(published.map(r => r.city).filter(Boolean))]
    .sort()
    .forEach(name => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      city.appendChild(option);
    });

  function render() {
    const q = search.value.trim().toLowerCase();
    const selectedCity = city.value;
    const rows = published.filter(r =>
      (!selectedCity || r.city === selectedCity) &&
      (!q || [r.name, r.city, r.address, r.description]
        .filter(Boolean).join(" ").toLowerCase().includes(q))
    );

    grid.replaceChildren();

    if (!rows.length) {
      const title = published.length ? "No matching restaurants." : "Our directory is getting ready.";
      const message = published.length
        ? "Try another search or choose a different city."
        : "Restaurant listings will appear here after they have been reviewed and published by the Restaurant Digest team.";
      showMessage(title, message);
      return;
    }

    rows.forEach(r => {
      const card = document.createElement("article");
      card.className = "restaurant-card";
      const body = document.createElement("div");
      body.className = "card-body";

      const tag = document.createElement("div");
      tag.className = "card-tag";
      tag.textContent = r.city || "RESTAURANT";

      const title = document.createElement("h3");
      title.textContent = r.name || "Restaurant";

      const desc = document.createElement("p");
      desc.textContent = r.description || "";

      const address = document.createElement("p");
      address.textContent = r.address || "";

      body.append(tag, title, desc, address);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  search.addEventListener("input", render);
  city.addEventListener("change", render);
  render();
});
