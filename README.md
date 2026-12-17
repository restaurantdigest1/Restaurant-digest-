# Restaurant Digest — simple public directory

This is a static website. It does not require Supabase, passwords, an admin dashboard, or a database to display the directory.

## Files
- `index.html` — website page
- `styles.css` — visual design
- `restaurants.js` — restaurant directory data
- `app.js` — search and city filter

## Add a restaurant
Edit `restaurants.js` and add a real, verified listing to `window.RESTAURANTS`. Only set `status: "published"` after the listing has been checked and approved.

Example:
```js
window.RESTAURANTS = [
  {
    name: "Verified restaurant name",
    city: "Kigali",
    address: "Verified address",
    description: "A factual short description.",
    image: "https://example.com/restaurant-photo.jpg",
    status: "published",
    evaluated: false
  }
];
```

Only add `evaluated: true` and a numeric `score` after a documented evaluation has been completed. Do not invent scores.

## Publish
Upload the files in this folder to the root of the existing GitHub repository and keep GitHub Pages configured to deploy from the `main` branch using the existing workflow.
