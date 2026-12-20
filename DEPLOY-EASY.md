# Put Pulse online - 3 easy steps (about 10 minutes, all free)

You need two free accounts: **GitHub** and **Render**, plus a free **MongoDB Atlas** database.
Everything runs as ONE website (no separate frontend/backend hosting, no CORS, no Vercel).

## Step 1 - Get a free database link (MongoDB Atlas)
1. Go to https://www.mongodb.com/cloud/atlas/register and sign up.
2. Create a **free (M0)** cluster. When asked, create a database user (username + password, write them down).
3. In **Network Access**, click *Add IP Address* > *Allow access from anywhere* > Confirm.
4. Click **Connect > Drivers** and copy the link that looks like
   `mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/`
   Replace `USER` and `PASSWORD` with yours and add `pulse` before any `?`, e.g.
   `mongodb+srv://sam:secret@cluster0.abcde.mongodb.net/pulse`

## Step 2 - Send the code to GitHub (one double-click)
Double-click **`publish.bat`** (Windows) or **`publish.command`** (Mac) or run `./publish.sh` (Linux).
- If you use the GitHub CLI it does everything by itself.
- Otherwise it tells you to create an empty repo named `pulse-social` on https://github.com/new and asks you to paste the repo URL.

## Step 3 - Deploy on Render (one click)
The script opens the Render page for you (or open `https://render.com/deploy?repo=YOUR_REPO_URL`).
1. Log in to Render with GitHub.
2. Paste your Atlas link into **MONGODB_URI**.
3. Click **Deploy**. After 3-5 minutes you get a live link like `https://pulse-social.onrender.com`.

That live link is what you submit. Demo login for reviewers: **demo@pulse.app / demo1234** (or the "Try the live demo" button).

### Good to know
- Free Render sites sleep when idle; the first visit after a pause takes ~30 seconds. Open it once before sharing.
- Demo people and posts are added automatically to an empty database. To turn this off, add an environment variable `SEED_DEMO=false`.
- The submission form wants a public GitHub repo (Step 2 creates it) and the live link (Step 3).
