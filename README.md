# Unreal Estate

A cozy building toy for places nobody should live: The Pit, Sprawl 2199,
Xenobloom, The Wrong Side and Gamma Zone. It takes after town painters such as
[Altstadt](https://store.steampowered.com/app/5123730/Altstadt/), Townscaper and Tiny Glade.

    npm install
    node build.mjs                                  # writes ../../public/games/unreal-estate.html
    NODE_PATH=$(npm root -g) node tests/hands.cjs ../../public/games/unreal-estate.html /tmp

`build.mjs` joins `src/*.js` in name order, adds a trimmed three.js, and writes one
HTML file that opens from disk. There are no model or sound files.
The only images are 16 mix covers in `art/`, which go on billboards and are put inside the HTML.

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
5. **The kits (`03` to `06b`)** each supply `wall`, `roof`, `under`, `corbel`, `string`,
   floor parts and residents. A new world is one new kit plus a sky and a palette.

## How the paint works

1. **Textures (`08-textures.js`)** are drawn on the graphics card at start-up, 21 of
   them, in well under a second. Each is a height map first, big shapes before small.
   Colour, bumps, shine and crevice shade all come from that height, so they agree.
   `node tests/tex.cjs built.html out.png` puts them all on one sheet.
2. **One material (`08b-paint.js`)** covers everything. Each corner of each piece says
   which surface it is, and the shader adds what only that surface has: rooms seen
   through windows, stained glass, lava in the cracks, lit glyphs. Shiny things
   reflect the world's own sky.
3. **Light that spills (`09-render.js`)**. Every window, sign and lamp adds its colour to
   a coarse 3D grid (`lightUp`); the shader reads it to light the walls and streets
   nearby and to darken narrow alleys.
4. **The picture**: contact shade, ink lines from depth, a light brush filter, bloom and
   a miniature blur. Pieces carry their own birthday, so the pop when they land and the
   replay of a whole town cost nothing extra.

## Plots, land and plans

- **Plots (`PLOTS` in `01-grid.js`)** are distance functions, one in JavaScript and the
  same one in GLSL for the sea and the rain. `gridOf` carves the triangles inside the
  outline and builds the grid from those. Anything kept per cell is made in an `onPlot`
  hook, so `setPlot` can swap the ground under a running game. `withPlot` borrows
  another plot's grid for a moment, for reading a plan or drawing a thumbnail. `elsewhere`
  (`07-assemble.js`) goes further and builds real houses on any grid, then puts the town
  back; the rooftop's facade and the street strip are made that way.
- **Land (`06i-land.js`)**. Each cell has 0 to 4 storeys of earth (`land`). Storey numbers
  are counted from sea level, so a house on a hill starts at `blocks[c][land[c]]`.
  Streets that meet a step grow stairs, and water falls.
- **Plans (`11-town.js`)** are text: `UE1`, the world, the cells, then sections that start
  with a dot and a letter: `g` plot, `l` land, `d` props, `b` props from number 64 on, `p` looks, `x` secret pieces,
  `o` gateways, `f` kinds of floor, `k` kinds of house, `t` Gamma factions, `s` seed,
  `m` mutation of a block (form plus eight times how far along, plus 32 for one that keeps to itself), `n` name. Keep old plans readable: add sections, never change one.

## The other files

| File | What it does |
| --- | --- |
| `06c` to `06h` | secret pieces, worlds that spread, gateways, merged windows, swapping parts, props |
| `06j-kinds.js` | the brush options: kinds of house (`HOUSES`) and floor (`FLOORS`), and the moods some give their neighbours |
| `06k-factions.js` | the six Gamma Zone factions, and the ground each one holds (`claim`) |
| `06l-nature.js` | plants for each world, the wilder garden kinds, and the grim extras for The Pit |
| `10a` to `10d` | what residents do, pets and pokes, weather, traffic |
| `06l2-bodies.js` | the damned: poses, and the mesher that wraps a skin round their bones |
| `06m-hell.js` | twelve hell brushes, what each does beside the others (`around`, `HELL_ODD`), stains, moods, and bodies for walls and props |
| `06o-boards.js` | five signs that hold a picture: a mix cover, the mix playing now, or the player's own |
| `09a-under.js` | what three of the plots stand on: a building, a sleeping animal, a folded sheet |
| `06p-grow.js` | mutation: what a structure turns into for its size and make-up (`sizeUp`, `FORMS`), and the limbs, crowns and bends it grows |
| `06q-kin.js` | mutated buildings and what is round them: feeding, joining up, what each form does to its neighbours |
| `06r-grounds.js` | the ground brushes of Sprawl 2199 and Xenobloom, and the helpers all of them use. `FINDS` lists what they do to each other |
| `06s-grounds.js` | the ground brushes of The Wrong Side and Gamma Zone. `GROUND` gives each brush's number by name |
| `06n-hellscape.js` | what stands on The Pit's horizon |
| `10f-hell.js` | the parts of hell that move: arms, flames, vents, hearts, and screams |
| `10g-beasts.js` | the parts of mutated buildings that move |
| `10h-stirring.js` | the parts of the ground brushes that move: one function for each in `WANT` |
| `10e-show.js` | the plain backgrounds, and switches for citizens and for weather and effects |
| `12b-mixes.js` | the soundtrack: Cutups mixes streamed from the web, beat and key found as they play |
| `13b` to `13d` | walking, photo mode and watching, copying |
| `13e-map.js` | a printable game map with names, notes and encounters |
| `13f-shelf.js` | saved estates: Save, Load, copies, one file for all of them, visiting, sharing |
| `13g-plots.js` | the plot picker, and moving a town between plots |
| `13h-model.js` | GLB export. The town shader is run onto flat pictures, which become the textures |
| `13i-brush.js` | the brush tray, the wide brush, and what opens with time or deeds (`need` and `mins` on a kind) |
| `13j-menu.js` | the right-click menu, which is a long press on a touch screen. X removes what is under the pointer |
| `13l-pictures.js` | loading, choosing, dropping and pasting pictures. The player's own stay in local storage and never go in a plan |
| `13m-street.js` | the street along the bottom: the town's houses in a row with residents, on the page or in a floating window |
| `14-panel.js` | the tool bar and the panel of options over the chosen tool (`#sub`, `placeSub`): colours, pieces, a picked prop, the three ways |
| `13n-ways.js` | Add as is, Transform and Mutate; the outline and words that say what would change; `showHouse` |
| `13o-stats.js` | the estate stats: `surveyTown` counts and works out, `drawStats` words it |
| `13k-starts.js` | wild starting towns (`STARTS`), and taking a town to another world (`crossOver`) |
| `13p-eyes.js` | the small window with a resident's view of the town, next and back. `paintAside` in `09-render.js` draws it |
| `13q-planner.js` | `planTown(world, wishes, seed)`: a whole town from a layout and eight sliders. Same input, same town |
| `13r-planner-sheet.js` | the Plan a whole town sheet, and `sketchTown`, which draws any plan as a small tilted sketch |
| `13s-asks.js` | residents' requests (`ASKS`: when one makes sense, when it is done, which tool does it), favours and what they open |
| `13t-lapse.js` | the time-lapse: `shootFrame` keeps what each change did (IndexedDB), `seekLapse` goes to any moment, and it records to a video |

To add a brush, push a row to `HOUSES` or `FLOORS`; plans store its number, so never reorder them.
A floor's number is one character in a plan, so `FLOORS` can hold 64; 60 are taken.
`PROPS` works the same way (128 fit in a plan, 69 are taken). A floor with a `w` only shows in the tray in
that world, or with that world's pieces in hand. A floor with a `tag` is noticed by its neighbours.

`tests/features.cjs <built html, absolute path> [groups]` checks each of these; the groups are the
keys of `GROUPS`. Run a few groups at a time, side by side, to keep it quick.

Residents (`10-life.js`) have five settings per world, one of them the world's own scene
(`OWN`). Add a scene there; add a body by giving a kit `folkB` or `folkC`.

Reading: [How Townscaper works](https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making),
[the Townscaper grid](https://boristhebrave.com/docs/sylves/1/articles/tutorials/townscaper.html),
[Tiny Glade interview](https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games).
