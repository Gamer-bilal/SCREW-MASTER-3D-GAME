# SCREW MASTER 3D (BLX GAMES)
    index.html, css/style.css
    js/levels.js   rules and 150-level generator
    js/scene.js    Three.js rendering, camera, animation
    js/app.js      screens, saving, sound
    manifest.json, service-worker.js, icons/, tests/test.js

Run: `python3 -m http.server 8000`, open http://localhost:8000. Test rules: `node tests/test.js`.

GitHub Pages: upload the folder contents to a repository root, then Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

Three.js r128 loads from cdnjs on the first visit (internet needed), then is cached for offline play.
Change `V` in service-worker.js on every update.
