// The lamp sockets and the moving lights must sit on the same centres.
export const towerLampHeights = [3.81, 3.40, 2.99, 2.58, 2.17, 1.79, 1.36, .95, .54];

// The same Three.js instance as the table is passed in so these static fittings
// can also be checked with the geometry library alone, without a GPU.
export function towerTrim(THREE, { frame, brass, edge, baseColor, accent }) {
  const trim = new THREE.Group();

  // Chamfer the outside corners and the lip of the chute. Both courses are
  // hollow: the closed gates hold the die, not a solid lid above the gates.
  function outline(half, cut) {
    const flat = half - cut;
    return [[-flat,half],[flat,half],[half,flat],[half,-flat],[flat,-half],
      [-flat,-half],[-half,-flat],[-half,flat]].map(([x,y]) => new THREE.Vector2(x,y));
  }
  function rim(material, half, y, depth) {
    const face = new THREE.Shape(outline(half, .15));
    face.holes.push(new THREE.Path(outline(.57, .075).reverse()));
    const geometry = new THREE.ExtrudeGeometry(face, {
      depth, bevelSize: .016, bevelThickness: .016, bevelSegments: 2,
    });
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    trim.add(mesh);
  }
  rim(frame, .82, 4.08, .068);
  rim(brass, .755, 4.18, .075);

  // Each repeated detail takes one draw. All matrices are fixed once at mount.
  function fittings(geometry, material, locations) {
    const pieces = new THREE.InstancedMesh(geometry, material, locations.length);
    const transform = new THREE.Matrix4();
    locations.forEach(([x,y,z,sx=1,sy=1,sz=1], index) => {
      pieces.setMatrixAt(index, transform.makeScale(sx,sy,sz).setPosition(x,y,z));
    });
    trim.add(pieces);
    return pieces;
  }

  // Brass surrounds on the left give each indicator a distinct setting.
  // Matching studs on the right keep the front rails balanced.
  const fasteners = [];
  for (const y of towerLampHeights) {
    fasteners.push([-.62,y,.69,.06,.06,.014], [.62,y,.705,.034,.034,.015]);
  }
  for (const x of [-.60, .60]) for (const y of [.35,1.61,3.25]) {
    fasteners.push([x,y,.683,.034,.034,.015]);
  }
  fittings(new THREE.SphereGeometry(1, 10, 8), edge, fasteners);

  // Turned brass corners echo the flared bases of the wooden pawns.
  const post = [[0,0],[.09,0],[.09,.024],[.051,.046],[.078,.086],
    [.072,.119],[.041,.15],[0,.167]].map(([r,y]) => new THREE.Vector2(r,y));
  fittings(new THREE.LatheGeometry(post, 12), edge,
    [[-.66,4.269,-.66],[.66,4.269,-.66],[-.66,4.269,.66],[.66,4.269,.66]]);

  // A line of enamel lozenges around the chute, in the table's own colours.
  const jewels = [];
  for (const side of [-.66, .66]) for (let i = -4; i <= 4; i++) {
    jewels.push([i*.126,4.271,side], [side,4.271,i*.126]);
  }
  const enamel = new THREE.MeshStandardMaterial({ roughness:.23, metalness:.14 });
  const inlay = fittings(new THREE.OctahedronGeometry(.058).scale(1, .55, 1), enamel, jewels);
  const dark = new THREE.Color(baseColor);
  const light = new THREE.Color(accent);
  jewels.forEach((_, i) => inlay.setColorAt(i, Math.floor(i/2) % 2 ? light : dark));
  return trim;
}
