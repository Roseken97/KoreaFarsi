# Hub bot GLB fix pipeline

How `public/models/hub-bot.glb` and `hub-bot-blank.webp` were made from the Tripo export
(`cute_robot_3d_model.glb`, not committed: 20.8 MB). Rerun it if the model is regenerated.
The region boxes in `masks.py`, `bake.py` and `smooth.mjs` are in model space
(feet at y = 0, 1 unit tall, facing +z) and must be re-measured for a different model.

1. Optimize: `gltf-transform optimize in.glb hub-bot.glb --compress meshopt --texture-compress webp --texture-size 2048 --simplify-ratio 0.3 --simplify-error 0.0003 --simplify-lock-border`
   (0.12 opens white seams along UV borders.)
2. Extract textures: `node extract.mjs hub-bot.glb tex`
3. Position/normal maps in UV space (served from a static server next to `node_modules`):
   `node shoot2.mjs uvmap.html shots 2048 "uv_hi=glb=hub-bot.glb&mode=hi" "uv_lo=…&mode=lo" "uv_nrm=…&mode=nrm"`, then decode to `uvdata.npz` (see `bake.py` header).
4. Chest print + face art from the app's own canvas code: `node gen.mjs gen chest=what=chest face_happy=expr=happy`
5. `python3 masks.py && python3 bake.py`: repaints chest print, clears the back-of-head stripe,
   blanks the visor (+ baked happy face), makes the scarf matte with lattice hem and sash,
   flattens the normal map under old relief, fills UV gutters.
6. `node swap.mjs hub-bot.glb fixed-png.glb tex/base_full.png tex/rm.png tex/normal.png`,
   `gltf-transform webp fixed-png.glb fixed.glb --quality 90`
7. `node smooth.mjs fixed.glb smooth.glb` (depth-only smoothing of sculpted relief on chest and visor),
   `gltf-transform meshopt smooth.glb hub-bot.glb`
8. `tex/base_blank.png` → `public/models/hub-bot-blank.webp` (visor without a face, used at runtime).
