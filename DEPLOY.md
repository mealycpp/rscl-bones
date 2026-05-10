# How to deploy this site on GitHub Pages

A complete walkthrough — no GitHub experience required.

## Before you start: add your logo

Put your **`logo.png`** file in the same folder as `index.html`. The site references it from both the navbar and the footer. If the file is missing, a styled "R" mark fallback renders instead, so the site still looks right either way.

Recommended specs for the logo:
- PNG format with transparent background
- ~200px wide minimum (rendered at 42-56px, so you want some retina headroom)
- Square or close to square works best

## Option A: The easy way (web upload, ~5 minutes)

1. **Create a GitHub account** (if you don't have one) at [github.com](https://github.com).

2. **Create a new repository:**
   - Click the **+** icon (top right) → **New repository**
   - Repository name: `bones-in-space` (or whatever you like)
   - Set it to **Public**
   - Check **Add a README file**
   - Click **Create repository**

3. **Upload the files:**
   - On your new repo page, click **Add file** → **Upload files**
   - Drag in all files: `index.html`, `style.css`, `script.js`, `README.md`, `DEPLOY.md`, **and `logo.png`**
   - Scroll down, click **Commit changes**

4. **Turn on GitHub Pages:**
   - Click **Settings** (top of the repo)
   - In the left sidebar, click **Pages**
   - Under **Build and deployment**:
     - Source: **Deploy from a branch**
     - Branch: **main** / **(root)**
     - Click **Save**

5. **Wait ~1 minute**, then refresh the Pages settings tab. Your site will be live at:
   ```
   https://YOUR-USERNAME.github.io/bones-in-space/
   ```

## Option B: Using Git on the command line

```bash
git init
git add .
git commit -m "Initial commit: Bones in Space — RSCL@CPP"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/bones-in-space.git
git push -u origin main
```

Then enable Pages in **Settings → Pages** as in Option A, step 4.

## Option C: For the mealycpp account

Since you already have `mealycpp.github.io/rscl-simulator/`, you could add this as a new repo on the same account:

1. Create new repo `bones-in-space` on the `mealycpp` account
2. Upload files (Option A, step 3)
3. Enable Pages (Option A, step 4)
4. URL becomes `https://mealycpp.github.io/bones-in-space/`

Or you could replace the existing simulator content if you prefer to use that URL.

## Updating the site

- **Web upload:** edit any file directly on GitHub (pencil icon), commit
- **Git:** `git add . && git commit -m "Update" && git push`

GitHub rebuilds the site automatically within ~1 minute.

## Verifying the deploy

Once live, check:
- ✅ Hero "Bones in Space" displays with gradient text
- ✅ Stars twinkle, nebulae glow softly in the background
- ✅ Logo appears in navbar (or fallback "R" if you skipped logo.png)
- ✅ Dr. El-Hadedy attribution card appears below subtitle
- ✅ Planet circles render in the "Across Worlds" section
- ✅ Simulator canvas shows green and pink cells with mineral particles
- ✅ Sliders update the metrics live
- ✅ "Play 24 mo" button animates time
- ✅ Source links open in new tabs

That's it.
