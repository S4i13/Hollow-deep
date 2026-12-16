import * as THREE from 'three';

// Right-hand flashlight. The SpotLight always exists (intensity 0 when off) so toggling never
// changes the light count, which would force shader recompiles (a hitch) in VR.
export class Flashlight {
  constructor() {
    this.on = false; this.root = new THREE.Group();
    const s = this.light = new THREE.SpotLight(0xfff0d2, 0, 16, .5, .55, 2);   // warm, ~29° half-angle, soft edge
    s.castShadow = true; s.shadow.mapSize.set(512, 512); s.shadow.camera.near = .1; s.shadow.camera.far = 16;
    s.shadow.bias = -.0004; s.shadow.normalBias = .02; s.shadow.autoUpdate = false;   // no shadow cost while off
    s.target.position.set(0, 0, -1); this.root.add(s, s.target);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.022, .026, .14, 10).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2b2f33 }));
    body.position.z = -.02;
    this.lensMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.022, 12), this.lensMat); lens.position.z = -.091; lens.rotation.y = Math.PI;
    this.root.add(body, lens);
  }
  toggle() {
    this.on = !this.on;
    this.light.intensity = this.on ? 100 : 0; this.light.shadow.autoUpdate = this.on;
    this.lensMat.color.setHex(this.on ? 0xfff2d6 : 0x333333);
  }
  attach(parent) { parent.add(this.root); }
  detach() { this.root.parent?.remove(this.root); }
}
