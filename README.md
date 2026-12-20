# InShot Movies

A responsive movie-link library for GitHub Pages. Visitors can browse and search movie titles. The configured admin can sign in and add, edit, or delete destinations. Supabase provides shared storage and server-enforced access rules.

## Connect the database

1. The Supabase project URL and public publishable key are already entered in `config.js`.
2. For a new database, open the Supabase project's SQL Editor and run `setup.sql` to create the `movies` table and row-level security policies. The policy grants write access only to `shivanandsharma189@gmail.com`.
   For an existing database, run only the three `ALTER TABLE` migration statements from `setup.sql` to add poster, quality, and language support. Do not rerun the policy creation statements on an existing database.
3. In Supabase Authentication, create an admin user for that email and choose a password. Keep the password in Supabase; do not add it to this repository.
4. After `setup.sql` succeeds, change `databaseReady: false` to `databaseReady: true` in `config.js`:

   ```js
   databaseReady: true
   ```

   The anon key is intended for browser apps; row-level security is what protects writes. Never use a `service_role` key in this site.

## Publish with GitHub Pages

1. Use the GitHub user-site repository named `shivanandsharma189-bit.github.io` in the GitHub account `shivanandsharma189-bit`.
2. On the repository's **Upload files** page, select the files directly inside this folder: `index.html`, `styles.css`, `app.js`, `config.js`, `README.md`, `setup.sql`, and `inshot-movies-logo.png`.
3. Commit the upload to the `main` branch.
4. In **Settings → Pages → Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, then save.

The address is `https://shivanandsharma189-bit.github.io/`. A custom domain needs its full registered name (including `.com`, `.net`, etc.) and DNS setup in GitHub Pages.

This is an unbuilt static site, so no package install or build command is needed. Keep `config.js` in the published files only after adding the public Supabase project URL and anon key. The backend policy protects the movie write operations even though the public site code can be inspected. Movie posters use image URLs, and quality and language are optional details.
