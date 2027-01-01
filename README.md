# Pehar

A lake hotel where your day is the booking. You scroll through twenty-four hours in 3D, from three to three, and keep what you like. What you keep appears in the scene, adds to the price, and becomes the day you reserve. Pehar is an invented hotel: prices are samples and nothing is booked or charged.

Live: https://pehar-hotel.vercel.app

## Run it

    npm install
    npm run dev       # http://localhost:5210
    npm test          # booking rules
    npm run build     # finished site in dist/

## Change it

- `src/stay.ts`: every hour, choice, word and price
- `src/scene/Rig.tsx`: the camera's walk. `src/hours.ts`: when each light comes and goes
- `src/styles.css`: colours and type

## Where things come from

| Part | Made with |
| --- | --- |
| The hotel, lake, furniture layout, boat, lamps | Blender, `blender/pehar.py` |
| Light at four hours, baked once | Blender Cycles, `blender/bake.py` |
| The photographs | Blender Cycles, `blender/shots.py` |
| The live 3D site | three.js, React Three Fiber, `src/scene` |
| The film of the day a guest made | Remotion, `video/remotion`, played live on the page |
| The loading film and the vertical reel | HyperFrames, `video/hyperframes` |
| Sound: six beds that follow the hour and the place, one sound per choice | earshot, new takes of public-domain recordings, `sound/`, `src/sound.ts` |
| Furniture, plants, textures, skies | Poly Haven (CC0), `npm run assets` |

After changing the building: `bash blender/all.sh 2048 96 192`, then `node scripts/web_models.mjs` and `python scripts/web_images.py light`. Try `bash blender/all.sh 512 16 16` first; it takes about a minute. `.cache/blender.txt` holds the path to Blender. Blender and Python fail from very long folders on Windows, so the scripts expect this folder as drive V: (`subst V: .`).

Sound: `python scripts/sound.py site` packs `sound/raw` into `public/sound`; `python scripts/sound.py films` scores `video/out/reel.mp4` and `day.mp4`, so run it again after rendering either film. It needs Python with numpy and soundfile, and ffmpeg. The large unpacked recordings in `sound/raw` are not in this repository; the finished ones are in `public/sound`. How loud each place is: `mix` in `src/sound.ts`.

Checks on the running site: `node scripts/try.mjs` uses it as a guest would, `node scripts/look.mjs <folder> 1280x720 0 1 2` takes pictures.

Remotion is free for individuals and small companies; larger ones need a licence (remotion.dev/license).
