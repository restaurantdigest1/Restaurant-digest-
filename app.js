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
    loginMessage.textContent =
      "Website configuration is missing. Please check config.js.";
    return;
  }

  const db = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey
  );

  const ratingFields = [
    { key: "food_quality", label: "Food quality", weight: 30 },
    { key: "customer_service", label: "Customer service", weight: 20 },
    { key: "cleanliness", label: "Cleanliness", weight: 15 },
    { key: "value_for_money", label: "Value for money", weight: 15 },
    { key: "atmosphere", label: "Atmosphere", weight: 10 },
    { key: "consistency", label: "Consistency", weight: 10 }
  ];

  const ratingLabels = {
    1: "Poor",
    2: "Average",
    3: "Good",
    4: "Excellent"
  };

  function withTimeout(promise, label) {
    let timer;

    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error(label + " timed out. Please refresh and try again.")
          );
        }, 20000);
      })
    ]).finally(() => clearTimeout(timer));
  }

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
          .update({ is_published: publish })
          .eq("id", restaurant.id)
          .select("id")
          .single(),
        "Updating publication"
      );

      if (error) throw error;
      if (!data) throw new Error("The restaurant was not updated.");

      await loadRestaurants();
    } catch (error) {
      button.disabled = false;
      button.textContent = publish ? "Publish" : "Unpublish";
      alert("Could not update listing: " + error.message);
    }
  }

  async function saveEvaluation(restaurant, ratings, button, message) {
    const score = calculateWeightedScore(ratings);

    button.disabled = true;
    button.textContent = "Saving evaluation...";
    message.textContent = "Please wait while the evaluation is saved.";

    try {
      const { data, error } = await withTimeout(
        db.from("restaurants")
          .update({
            food_quality: ratings.food_quality,
            customer_service: ratings.customer_service,
            cleanliness: ratings.cleanliness,
            value_for_money: ratings.value_for_money,
            atmosphere: ratings.atmosphere,
            consistency: ratings.consistency,
            weighted_score: score,
            evaluation_status: "evaluated",
            updated_at: new Date().toISOString()
          })
          .eq("id", restaurant.id)
          .select("id")
          .single(),
        "Saving evaluation"
      );

      if (error) throw error;
      if (!data) throw new Error("The evaluation was not saved.");

      message.textContent =
        "Evaluation saved. Weighted score: " + score + "/100.";

      await loadRestaurants();
    } catch (error) {
      message.textContent = "Could not save evaluation: " + error.message;
      button.disabled = false;
      button.textContent = "Save evaluation";
    }
  }

  function createEvaluationForm(restaurant) {
    const form = document.createElement("form");
    form.className = "evaluation-form";

    const heading = document.createElement("h4");
    heading.textContent = "Restaurant evaluation";
    form.appendChild(heading);

    const note = document.createElement("p");
    note.textContent =
      "Choose one rating for each category. Only evaluate restaurants you have actually reviewed.";
    form.appendChild(note);

    const selects = {};

    ratingFields.forEach(field => {
      const label = document.createElement("label");
      label.textContent = field.label + " (" + field.weight + "%)";

      const select = document.createElement("select");
      select.required = true;
      select.name = field.key;

      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Choose rating";
      select.appendChild(placeholder);

      Object.entries(ratingLabels).forEach(([value, text]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = text;
        select.appendChild(option);
      });

      const existingValue = restaurant[field.key];

      if (existingValue !== null && existingValue !== undefined) {
        select.value = String(existingValue);
      }

      label.appendChild(select);
      form.appendChild(label);
      selects[field.key] = select;
    });

    const preview = document.createElement("p");
    preview.className = "status";
    preview.textContent = "Select all six ratings to calculate the score.";
    form.appendChild(preview);

    function getRatings() {
      const ratings = {};

      for (const field of ratingFields) {
        const value = Number(selects[field.key].value);

        if (!value || value < 1 || value > 4) {
          return null;
        }

        ratings[field.key] = value;
      }

      return ratings;
    }

    function updatePreview() {
      const ratings = getRatings();

      preview.textContent = ratings
        ? "Calculated weighted score: " +
          calculateWeightedScore(ratings) +
          "/100"
        : "Select all six ratings to calculate the score.";
    }

    Object.values(selects).forEach(select => {
      select.addEventListener("change", updatePreview);
    });

    updatePreview();

    const message = document.createElement("p");
    message.className = "status";
    form.appendChild(message);

    const button = document.createElement("button");

    // Important: this is a normal button, not a form-submit button.
    button.type = "button";
    button.className = "primary-btn";
    button.textContent = "Save evaluation";

    button.addEventListener("click", () => {
      const ratings = getRatings();

      if (!ratings) {
        message.textContent = "Please complete all six ratings.";
        return;
      }

      saveEvaluation(restaurant, ratings, button, message);
    });

    form.appendChild(button);

    return form;
  }

  async function loadRestaurants() {
    adminList.textContent = "Loading listings...";

    try {
      const { data, error } = await withTimeout(
        db.from("restaurants")
          .select(
            "id,name,city,evaluation_status,is_published," +
            "food_quality,customer_service,cleanliness," +
            "value_for_money,atmosphere,consistency,weighted_score"
          )
          .order("created_at", { ascending: false }),
        "Loading restaurants"
      );

      if (error) throw error;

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
          (restaurant.evaluation_status || "Not evaluated") +
          (restaurant.is_published
            ? " · Published"
            : " · Not published");

        item.append(name, details);

        if (
          restaurant.evaluation_status === "evaluated" &&
          restaurant.weighted_score !== null
        ) {
          const score = document.createElement("p");
          score.textContent =
            "Weighted score: " + restaurant.weighted_score + "/100";
          item.appendChild(score);
        }

        item.appendChild(createEvaluationForm(restaurant));

        const publishButton = document.createElement("button");
        publishButton.type = "button";
        publishButton.className = "secondary-btn";
        publishButton.textContent =
          restaurant.is_published ? "Unpublish" : "Publish";

        publishButton.addEventListener("click", () => {
          changePublication(
            restaurant,
            !restaurant.is_published,
            publishButton
          );
        });

        item.appendChild(publishButton);
        adminList.appendChild(item);
      });
    } catch (error) {
      adminList.textContent =
        "Could not load listings: " + error.message;
    }
  }

  async function showDashboard(user) {
    if (!user) {
      throw new Error("No signed-in user was returned.");
    }

    const { data: admin, error } = await withTimeout(
      db.from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle(),
      "Administrator verification"
    );

    if (error) throw error;

    if (!admin) {
      await db.auth.signOut();
      throw new Error(
        "This account is not listed as an administrator."
      );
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
      const { data, error } = await withTimeout(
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
    loginMessage.textContent = "Signing out...";

    try {
      const { error } = await withTimeout(
        db.auth.signOut(),
        "Sign-out"
      );

      if (error) throw error;

      dashboard.classList.add("hidden");
      loginPanel.classList.remove("hidden");
      loginMessage.textContent = "You have signed out.";
    } catch (error) {
      loginMessage.textContent =
        "Sign-out problem: " + error.message;
    }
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
      saveMessage.textContent =
        "Restaurant name and URL slug are required.";
      return;
    }

    try {
      const { error } = await withTimeout(
        db.from("restaurants").insert(restaurant),
        "Saving restaurant"
      );

      if (error) throw error;

      saveMessage.textContent =
        "Saved as a pending listing. It is not published or ranked.";

      restaurantForm.reset();
      await loadRestaurants();
    } catch (error) {
      saveMessage.textContent = "Could not save: " + error.message;
    }
  });

  (async () => {
    try {
      const { data, error } = await withTimeout(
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
