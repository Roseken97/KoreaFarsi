import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import fs from "fs";
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const [,, src, out, baseImg, rmImg, nImg] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(src);
const mat = doc.getRoot().listMaterials()[0];
for (const [tex, file] of [[mat.getBaseColorTexture(), baseImg], [mat.getMetallicRoughnessTexture(), rmImg], [mat.getNormalTexture(), nImg]]) {
  if (!file) continue;
  tex.setImage(fs.readFileSync(file)).setMimeType("image/png");
}
mat.setName("hub-bot");
await io.write(out, doc);
