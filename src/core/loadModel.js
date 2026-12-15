// Carga un modelo glTF guardado como .json con los datos embebidos.
// El visor de páginas bloquea las peticiones a direcciones "data:", así que en
// vez de dejar que el cargador las pida, decodificamos los datos aquí y le
// entregamos un GLB armado en memoria.
const MAGIC = 0x46546c67, JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942;

function base64ToBytes(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function toGlb(gltf) {
  const uri = gltf.buffers[0].uri;
  const bin = base64ToBytes(uri.slice(uri.indexOf(',') + 1));
  delete gltf.buffers[0].uri;
  const json = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonLen = Math.ceil(json.length / 4) * 4;
  const binLen = Math.ceil(bin.length / 4) * 4;
  const total = 12 + 8 + jsonLen + 8 + binLen;
  const buf = new ArrayBuffer(total);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  view.setUint32(0, MAGIC, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonLen, true);
  view.setUint32(16, JSON_CHUNK, true);
  bytes.fill(0x20, 20, 20 + jsonLen);
  bytes.set(json, 20);
  const b = 20 + jsonLen;
  view.setUint32(b, binLen, true);
  view.setUint32(b + 4, BIN_CHUNK, true);
  bytes.set(bin, b + 8);
  return buf;
}

export async function loadModel(loader, url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo cargar ${url} (${res.status})`);
  const glb = toGlb(await res.json());
  return loader.parseAsync(glb, '');
}
