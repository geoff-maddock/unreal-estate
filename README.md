# Unreal Estate

A cozy building toy for places nobody should live: The Pit, Sprawl 2199,
Xenobloom and The Wrong Side. It takes after town painters such as
[Altstadt](https://store.steampowered.com/app/5123730/Altstadt/), Townscaper and Tiny Glade.

    npm install
    node build.mjs                                  # writes ../../public/games/unreal-estate.html
    NODE_PATH=$(npm root -g) node tests/hands.cjs ../../public/games/unreal-estate.html /tmp

`build.mjs` joins `src/*.js` in name order, adds a trimmed three.js, and writes one
HTML file that opens from disk. There are no image, model or sound files.

## How the pieces work

1. **The plot (`01-grid.js`)** is an irregular quad grid, the Townscaper method: a
   hexagon of triangles, paired at random into quads, split, then relaxed until each
   cell is nearly square. It is what makes a street bend.
2. **Bending pieces to fit (`02-geometry.js`)**. A wall piece is drawn flat, as
   across, up and out. `onWall` wraps it along its cell's crooked side and round its
   corners, so one kit fits every cell.
3. **Joining up**. No piece is chosen by the player. A cell looks at its neighbours:
   shared sides get no wall, open corners are rounded, and a roof takes its height
   from how far it is from an open edge (`depthOf`). Neighbours read the same number
   on the edge they share, so roofs merge without a table of special cases. Townscaper
   does this with several hundred hand-made tiles and wave function collapse.
4. **Rules that notice things (`07-assemble.js`)**. A street outside makes a door.
   A walled-in patch becomes a courtyard. Two facing walls get something strung
   between them. A street over a river is a bridge.
5. **The kits (`03` to `06`)** each supply `wall`, `roof`, `under`, `corbel`, `string`,
   floor parts and residents. A new world is one new kit plus a sky and a palette.

## How the paint works

`08-paint.js` is one material. Each corner of each piece says which surface it is
(stone, skin, lit tower, eye) and the shader paints it from noise. `09-render.js` then
does the picture: contact shade, ink lines from depth, a brush-stroke filter
(Kuwahara), bloom, and a little miniature blur. Pieces carry their own birthday, so
the pop when they land, and the replay of a whole town, cost nothing extra.

Reading: [How Townscaper works](https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making),
[the Townscaper grid](https://boristhebrave.com/docs/sylves/1/articles/tutorials/townscaper.html),
[Tiny Glade interview](https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games).
