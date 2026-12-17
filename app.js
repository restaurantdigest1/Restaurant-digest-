(() => {
  const all = Array.isArray(window.RESTAURANTS) ? window.RESTAURANTS : [];
  const published = all.filter(r => r.status === "published");
  const grid = document.getElementById("restaurant-grid");
  const search = document.getElementById("search");
  const city = document.getElementById("city");
  document.getElementById("year").textContent = new Date().getFullYear();

  [...new Set(published.map(r => r.city).filter(Boolean))].sort().forEach(name => {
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
      (!q || [r.name, r.city, r.address, r.description].join(" ").toLowerCase().includes(q))
    );
    grid.replaceChildren();

    if (!rows.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const title = document.createElement("h3");
      title.textContent = published.length ? "No matching restaurants." : "Our directory is getting ready.";
      const message = document.createElement("p");
      message.textContent = published.length ? "Try another search or choose a different city." : "Restaurant listings will appear here after they have been added and reviewed.";
      empty.append(title, message);
      grid.appendChild(empty);
      return;
    }

    rows.forEach(r => {
      const card = document.createElement("article");
      card.className = "restaurant-card";
      if (r.image) {
        const img = document.createElement("img");
        img.src = r.image;
        img.alt = r.name + " restaurant";
        img.loading = "lazy";
        card.appendChild(img);
      }
      const body = document.createElement("div");
      body.className = "card-body";
      const tag = document.createElement("div");
      tag.className = "card-tag";
      tag.textContent = r.city || "RESTAURANT";
      const title = document.createElement("h3");
      title.textContent = r.name;
      const desc = document.createElement("p");
      desc.textContent = r.description || "";
      const address = document.createElement("p");
      address.textContent = r.address || "";
      body.append(tag, title, desc, address);
      if (r.evaluated === true && Number.isFinite(r.score)) {
        const score = document.createElement("div");
        score.className = "score";
        score.textContent = "EDITORIAL SCORE  ·  " + r.score + "/100";
        body.appendChild(score);
      }
      card.appendChild(body);
      grid.appendChild(card);
    });
  }
  search.addEventListener("input", render);
  city.addEventListener("change", render);
  render();
})();
