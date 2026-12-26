# CANOPY Geometry · London Underground

[Project page](https://canopy-world.github.io/canopy-geometry-tube/) · [Station and line data](https://github.com/CANOPY-WORLD/canopy-geometry-tube-atlas)

[Explore eight stations in 3D](https://canopy-world.github.io/canopy-geometry-tube/stations/). The standalone preview covers 48 scenes, including entrances, passages and platforms. Pick a station, select a scene or lower **Cutaway** to inspect the interior. Drag to orbit, right-drag to pan and scroll or pinch to zoom. The station ID in the URL links to that station.

The preview reads the [corrected atlas](https://github.com/CANOPY-WORLD/canopy-geometry-tube-atlas/tree/e82d8356e13c39708aaab87a6e8df58d6f7f8038) at `e82d8356e13c39708aaab87a6e8df58d6f7f8038`. It checks the SHA-256 of the manifest, the station files and the public [London Geometry Atlas engine](https://github.com/SRST-by722/london-geometry-atlas/blob/02f66f964a0a897f13719cf4c1454fad32a659db/viewer/engine.js) before use. Each scene takes its position and heading from the assigned platform. Heights are in metres above Ordnance Datum. The page needs WebGL 2 and a network connection.

This preview shows static station geometry in isolation. The wider street and building layers, train paths and passenger paths are omitted. The home page diagram is schematic. See the atlas [known limits](https://github.com/CANOPY-WORLD/canopy-geometry-tube-atlas/tree/e82d8356e13c39708aaab87a6e8df58d6f7f8038#accuracy) and [source credits](https://github.com/CANOPY-WORLD/canopy-geometry-tube-atlas/blob/e82d8356e13c39708aaab87a6e8df58d6f7f8038/SOURCES.md) before reusing the data.

## Contributing

Open viewer pull requests against `gh-pages`. GitHub Pages serves the repository root directly. For changes that need new data, merge the corresponding atlas pull request first and pin the viewer to that atlas commit.

To preview the page locally, run the following command from the repository root and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```
