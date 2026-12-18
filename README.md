# loop.sh

The Loop software factory website, interactive walkthrough and documentation.

GitHub Pages serves the `docs/` directory on `main`. The site uses static HTML, CSS and JavaScript.

## Preview locally

Run `python3 -m http.server 8080 --directory docs --bind 127.0.0.1` and open http://127.0.0.1:8080/.

## Update the documentation

Edit the topic files in `topics/` and run `node build-docs.cjs`. The script rebuilds the navigation and extracts the workflow from the simulator. Commit the generated pages and example YAML alongside the source.

The homepage lives in `docs/index.html` and the interactive walkthrough in `docs/explore/index.html`.
