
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

  function makeField(labelText, value, type = "text") {
    const label = document.createElement("label");
    label.textContent = labelText;
    const input = document.createElement("input");
    input.type = type;
    input.value = value || "";
    label.appendChild(input);
    return { label, input };
  }

  function makeTextarea(labelText, value) {
    const label = document.createElement("label");
    label.textContent = labelText;
    const input = document.createElement("textarea");
    input.rows = 4;
    input.value = value || "";
    label.appendChild(input);
    return { label, input };
  }

  async function uploadRestaurantPhoto(file, slug) {
    if (!file) return null;

    if (!file.type || !file.type.startsWith("image/")) {
      throw new Error("Please choose an image file.");
    }

    if (file.size > 8 * 1024 * 1024) {
      throw new Error("Please choose an image smaller than 8 MB.");
    }

    const extension = (file.name.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "jpg";

    const safeSlug = (slug || "restaurant")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-");

    const uniqueName =
      Date.now() + "-" + Math.random().toString(36).slice(2);

    const filePath = safeSlug + "/" + uniqueName + "." + extension;

    const { error } = await timeout(
      db.storage.from("restaurant-photos").upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      }),
      "Uploading restaurant photo"
    );

    if (error) throw error;

    const { data } = db.storage
      .from("restaurant-photos")
      .getPublicUrl(filePath);

    if (!data || !data.publicUrl) {
      throw new Error("The photo uploaded, but its public URL could not be created.");
    }

    return data.publicUrl;
  }

  async function loadRestaurants() {
    adminList.textContent = "Loading listings...";

    try {
      const { data, error } = await timeout(
        db.from("restaurants")
          .select("id,name,slug,city,address,description,country_code,rank_number,is_published,cuisine_type,photo_url")
          .order("rank_number", { ascending: true, nullsFirst: false }),
        "Loading restaurants"
      );

      if (error) throw error;

      adminList.replaceChildren();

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
          " · " + formatRank(restaurant.rank_number) +
          " · " + (restaurant.is_published ? "Published" : "Unpublished");

        item.append(heading, details);

        if (restaurant.cuisine_type) {
          const cuisine = document.createElement("p");
          cuisine.textContent = "Cuisine: " + restaurant.cuisine_type;
          item.appendChild(cuisine);
        }

        if (restaurant.photo_url) {
          const image = document.createElement("img");
          image.src = restaurant.photo_url;
          image.alt = (restaurant.name || "Restaurant") + " photo";
          image.loading = "lazy";
          image.style.width = "100%";
          image.style.maxWidth = "300px";
          image.style.height = "180px";
          image.style.objectFit = "cover";
          image.style.borderRadius = "6px";
          image.onerror = () => image.style.display = "none";
          item.appendChild(image);
        }

        // EDIT RESTAURANT DETAILS

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "secondary-btn";
        editButton.textContent = "Edit details";

        const editForm = document.createElement("form");
        editForm.className = "hidden";

        const name = makeField("Restaurant name", restaurant.name);
        const slug = makeField("Slug", restaurant.slug);
        const city = makeField("City", restaurant.city);
        const address = makeField("Address", restaurant.address);
        const cuisine = makeField("Cuisine type", restaurant.cuisine_type);
        const description = makeTextarea(
          "Short description",
          restaurant.description
        );

        const photoLabel = document.createElement("label");
        photoLabel.textContent = "Choose a new restaurant photo (optional)";

        const photoInput = document.createElement("input");
        photoInput.type = "file";
        photoInput.accept = "image/*";
        photoLabel.appendChild(photoInput);

        const photoHint = document.createElement("p");
        photoHint.className = "hint";
        photoHint.textContent =
          "Leave this empty to keep the current photo. Maximum 8 MB.";

        [
          name.label,
          slug.label,
          city.label,
          address.label,
          cuisine.label,
          photoLabel,
          photoHint,
          description.label
        ].forEach(field => editForm.appendChild(field));

        const editMessage = document.createElement("p");
        editMessage.className = "status";

        const updateButton = document.createElement("button");
        updateButton.type = "submit";
        updateButton.className = "primary-btn";
        updateButton.textContent = "Save details";

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "secondary-btn";
        cancelButton.textContent = "Cancel";

        editForm.append(updateButton, cancelButton, editMessage);

        editButton.addEventListener("click", () => {
          editForm.classList.toggle("hidden");
          editButton.textContent = editForm.classList.contains("hidden")
            ? "Edit details"
            : "Close editor";
        });

        cancelButton.addEventListener("click", () => {
          editForm.classList.add("hidden");
          editButton.textContent = "Edit details";
        });

        editForm.addEventListener("submit", async event => {
          event.preventDefault();

          if (!name.input.value.trim() || !slug.input.value.trim()) {
            editMessage.textContent = "Restaurant name and slug are required.";
            return;
          }

          updateButton.disabled = true;
          updateButton.textContent = "Saving...";

          try {
            const updates = {
              name: name.input.value.trim(),
              slug: slug.input.value.trim(),
              city: city.input.value.trim(),
              address: address.input.value.trim(),
              cuisine_type: cuisine.input.value.trim(),
              photo_url: restaurant.photo_url || null,
              description: description.input.value.trim()
            };

            const newPhoto = photoInput.files[0];

            if (newPhoto) {
              editMessage.textContent = "Uploading new photo...";
              updates.photo_url = await uploadRestaurantPhoto(
                newPhoto,
                updates.slug
              );
            }

            editMessage.textContent = "Saving restaurant details...";

            const { error } = await timeout(
              db.from("restaurants")
                .update(updates)
                .eq("id", restaurant.id),
              "Saving restaurant details"
            );

            if (error) throw error;

            editMessage.textContent = "Restaurant details updated.";
            await loadRestaurants();

          } catch (error) {
            editMessage.textContent =
              "Could not save details: " + error.message;
            updateButton.disabled = false;
            updateButton.textContent = "Save details";
          }
        });

        item.append(editButton, editForm);

        // SAVE POSITION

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
            await loadRestaurants();

          } catch (error) {
            message.textContent = "Could not save position: " + error.message;
            saveRankButton.disabled = false;
            saveRankButton.textContent = "Save position";
          }
        });

        // PUBLISH OR UNPUBLISH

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

        item.append(rankLabel, saveRankButton, publishButton, message);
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

  // LOGIN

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

  // LOGOUT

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

  // ADD NEW RESTAURANT

  restaurantForm.addEventListener("submit", async event => {
    event.preventDefault();

    const button = restaurantForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "Saving...";

    const restaurant = {
      name: document.getElementById("r-name").value.trim(),
      slug: document.getElementById("r-slug").value.trim(),
      city: document.getElementById("r-city").value.trim(),
      address: document.getElementById("r-address").value.trim(),
      cuisine_type: document.getElementById("r-cuisine").value.trim(),
      photo_url: null,
      description: document.getElementById("r-description").value.trim(),
      country_code: "RW",
      rank_number: Number(document.getElementById("r-rank").value),
      is_published: false
    };

    const photoFile = document.getElementById("r-photo-file").files[0];

    try {
      if (
        !restaurant.name ||
        !restaurant.slug ||
        !Number.isInteger(restaurant.rank_number) ||
        restaurant.rank_number < 1 ||
        restaurant.rank_number > 100
      ) {
        throw new Error(
          "Complete the name, slug and a position from 1 to 100."
        );
      }

      if (photoFile) {
        saveMessage.textContent = "Uploading restaurant photo...";
        restaurant.photo_url = await uploadRestaurantPhoto(
          photoFile,
          restaurant.slug
        );
      }

      saveMessage.textContent = "Saving restaurant...";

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
      button.textContent = "Save restaurant";
    }
  });

  // CHECK EXISTING LOGIN SESSION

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
