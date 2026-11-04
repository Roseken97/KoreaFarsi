import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import fs from "fs";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(process.argv[2]);
for (const t of doc.getRoot().listTextures()) { fs.writeFileSync(`${process.argv[3]}/${t.getName() || "tex"}.${t.getMimeType().split("/")[1]}`, t.getImage()); console.log(t.getName(), t.getMimeType(), t.getSize()); }
