# Supper

A recipe book and shopping list that installs on an iPhone from a link.

## Put it online (once)

1. On github.com, create a new public repository called `supper`.
2. Choose "uploading an existing file" and upload every file in this folder, not the folder itself. Commit.
3. Open Settings, then Pages. Under Branch pick `main` and `/ (root)`, then Save.
4. After a minute or so the app is at `https://YOUR-USERNAME.github.io/supper/`

## Install it

Open the link in Safari, tap Share, choose "Add to Home Screen", then open it from the icon.
Install before adding recipes: Safari and the Home Screen app store data separately.

## Recipes from a link

Web apps can't read other websites themselves, so a small Cloudflare Worker (`helper/worker.js`) fetches the page.

1. On dash.cloudflare.com, create a Worker, replace its code with `helper/worker.js`, and deploy it.
2. Put its `https://….workers.dev/` address in `HELPER` in `index.html`, and change the `CACHE` name in `sw.js`.

The Link option stays hidden until `HELPER` is set. If the app moves to a new address, update `ALLOWED` in the Worker.
The helper receives the links people paste, and nothing else from the app. Photos load from the original website.

## Good to know

- Recipes are saved on each person's own phone. Nothing is sent to GitHub.
- Deleting the app deletes its recipes. Share > Save a backup makes a file that can be restored.
- To update the app, upload new versions of all the files, including `sw.js`. Phones pick it up the next time or two the app is opened.
