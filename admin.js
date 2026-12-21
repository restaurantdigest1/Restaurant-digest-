
document.addEventListener("DOMContentLoaded", () => {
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
    loginMessage.textContent = "Configuration is missing. Check config.js.";
    return;
  }

  const db = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey
  );

  function timeout(promise, label) {
    let timer;

    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(label + " timed out. Please try again.")),
          20000
        );
      })
    ]).finally(() => clearTimeout(timer));
  }

  function formatRank(rank) {
    return rank ? String(rank).padStart(3, "0") : "Unranked";
  }

  async function loadRestaurants() {
    adminList.textContent = "Loading listings...";

    try {
      const { data, error } = await timeout(
        db.from("restaurants")
          .select("id,name,city,country_code,rank_number,is_published,cuisine_type,photo_url")
          .order("rank_number", { ascending: true, nullsFirst: false }),
        "Loading restaurants"
      );

      if (error) throw error;

      adminList.innerHTML = "";

      if (!data || data.length === 0) {
        adminList.textContent = "No restaurants have been added yet.";
        return;
      }

      data.forEach(restaurant => {
        const item = document.createElement("div");
        item.className = "panel";

        const heading = document.createElement("h3");
        heading.textContent = restaurant.name || "Restaurant";

        const details = document.createElement("p");
        details.textContent =
          (restaurant.city || "City not listed") +
          " · " +
          formatRank(restaurant.rank_number) +
          " · " +
          (restaurant.is_published ? "Published" : "Unpublished");

        item.append(heading, details);

        if (restaurant.cuisine_type) {
          const cuisine = document.createElement("p");
          cuisine.textContent = "Cuisine: " + restaurant.cuisine_type;
          item.appendChild(cuisine);
        }

        if (restaurant.photo_url) {
          const image = document.createElement("img");
          image.src = restaurant.photo_url;
          image.alt = restaurant.name + " restaurant";
          image.loading = "lazy";
          image.style.width = "100%";
          image.style.maxWidth = "300px";
          image.style.height = "180px";
          image.style.objectFit = "cover";
          image.style.borderRadius = "6px";
          image.onerror = () => {
            image.alt = "Restaurant photo could not be loaded.";
            image.style.display = "none";
          };
          item.appendChild(image);
        }

        const rankLabel = document.createElement("label");
        rankLabel.textContent = "Position (001–100)";

        const rankInput = document.createElement("input");
        rankInput.type = "number";
        rankInput.min = "1";
        rankInput.max = "100";
        rankInput.value = restaurant.rank_number || "";
        rankInput.placeholder = "Enter position";
        rankLabel.appendChild(rankInput);

        const message = document.createElement("p");
        message.className = "status";

        const saveRankButton = document.createElement("button");
        saveRankButton.type = "button";
        saveRankButton.className = "primary-btn";
        saveRankButton.textContent = "Save position";

        saveRankButton.addEventListener("click", async () => {
          const rank = Number(rankInput.value);

          if (!Number.isInteger(rank) || rank < 1 || rank > 100) {
            message.textContent = "Enter a position between 1 and 100.";
            return;
          }

          saveRankButton.disabled = true;
          saveRankButton.textContent = "Saving...";

          try {
            const { error } = await timeout(
              db.from("restaurants")
                .update({ rank_number: rank })
                .eq("id", restaurant.id),
              "Saving position"
            );

            if (error) throw error;

            message.textContent = "Position saved.";
            await loadRestaurants();
          } catch (error) {
            message.textContent = "Could not save position: " + error.message;
            saveRankButton.disabled = false;
            saveRankButton.textContent = "Save position";
          }
        });

        const publishButton = document.createElement("button");
        publishButton.type = "button";
        publishButton.className = "secondary-btn";
        publishButton.textContent =
          restaurant.is_published ? "Unpublish" : "Publish";

        publishButton.addEventListener("click", async () => {
          if (!restaurant.is_published && !restaurant.rank_number) {
            message.textContent = "Assign a position before publishing.";
            return;
          }

          publishButton.disabled = true;
          publishButton.textContent = "Updating...";

          try {
            const { error } = await timeout(
              db.from("restaurants")
                .update({ is_published: !restaurant.is_published })
                .eq("id", restaurant.id),
              "Updating publication"
            );

            if (error) throw error;

            await loadRestaurants();
          } catch (error) {
            message.textContent = "Could not update: " + error.message;
            publishButton.disabled = false;
            publishButton.textContent =
              restaurant.is_published ? "Unpublish" : "Publish";
          }
        });

        item.append(
          rankLabel,
          saveRankButton,
          publishButton,
          message
        );

        adminList.appendChild(item);
      });
    } catch (error) {
      adminList.textContent = "Could not load listings: " + error.message;
    }
  }

  async function showDashboard(user) {
    if (!user) throw new Error("No signed-in user was returned.");

    const { data: admin, error } = await timeout(
      db.from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle(),
      "Administrator verification"
    );

    if (error) throw error;

    if (!admin) {
      await db.auth.signOut();
      throw new Error("This account is not listed as an administrator.");
    }

    loginPanel.classList.add("hidden");
    dashboard.classList.remove("hidden");

    await loadRestaurants();
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const button = loginForm.querySelector('button[type="submit"]');
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "Signing in...";
    button.disabled = true;

    try {
      const { data, error } = await timeout(
        db.auth.signInWithPassword({ email, password }),
        "Sign-in"
      );

      if (error) throw error;

      await showDashboard(data.user);
    } catch (error) {
      loginMessage.textContent = "Login problem: " + error.message;
    } finally {
      button.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      const { error } = await timeout(
        db.auth.signOut(),
        "Sign-out"
      );

      if (error) throw error;

      dashboard.classList.add("hidden");
      loginPanel.classList.remove("hidden");
      loginMessage.textContent = "You have signed out.";
    } catch (error) {
      loginMessage.textContent = "Sign-out problem: " + error.message;
    }
  });

  restaurantForm.addEventListener("submit", async event => {
    event.preventDefault();

    const button = restaurantForm.querySelector('button[type="submit"]');
    button.disabled = true;
    saveMessage.textContent = "Saving restaurant...";

    const restaurant = {
      name: document.getElementById("r-name").value.trim(),
      slug: document.getElementById("r-slug").value.trim(),
      city: document.getElementById("r-city").value.trim(),
      address: document.getElementById("r-address").value.trim(),
      cuisine_type: document.getElementById("r-cuisine").value.trim(),
      photo_url: document.getElementById("r-photo").value.trim(),
      description: document.getElementById("r-description").value.trim(),
      country_code: "RW",
      rank_number: Number(document.getElementById("r-rank").value),
      is_published: false
    };

    try {
      if (
        !restaurant.name ||
        !restaurant.slug ||
        !Number.isInteger(restaurant.rank_number) ||
        restaurant.rank_number < 1 ||
        restaurant.rank_number > 100
      ) {
        throw new Error("Complete the name, slug and a position from 1 to 100.");
      }

      const { error } = await timeout(
        db.from("restaurants").insert(restaurant),
        "Saving restaurant"
      );

      if (error) throw error;

      saveMessage.textContent =
        "Restaurant saved successfully as unpublished.";

      restaurantForm.reset();
      await loadRestaurants();
    } catch (error) {
      saveMessage.textContent = "Could not save: " + error.message;
    } finally {
      button.disabled = false;
    }
  });

  (async () => {
    try {
      const { data, error } = await timeout(
        db.auth.getSession(),
        "Checking your session"
      );

      if (error) throw error;

      if (data.session) {
        await showDashboard(data.session.user);
      }
    } catch (error) {
      loginMessage.textContent = error.message;
    }
  })();
});
