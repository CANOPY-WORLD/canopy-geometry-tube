# CANOPY Geometry · London Underground

[Project page](https://canopy-world.github.io/canopy-geometry-tube/) · [Station and line data](https://github.com/CANOPY-WORLD/canopy-geometry-tube-atlas)

This repository hosts the London Underground web viewer. The initial page links to the two repositories while the viewer and station models are in development. Its illustration is schematic.

## Contributing

Open viewer pull requests against `gh-pages`. GitHub Pages serves the repository root directly. For changes that need new data, merge the corresponding atlas pull request first and pin the viewer to that atlas commit.

To preview the page locally, run the following command from the repository root and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```
