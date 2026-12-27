import {
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Quaternion,
  Scene,
  ShaderChunk,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { fretAtBeat } from "./course";

/** Scene units travelled per beat, which is also one fret. */
const FRET = 5;
const LANE = 1.15;
const NECK_WIDTH = LANE * 6.3;
const FRETS_AHEAD = 20;
const FRETS_BEHIND = 3;
const AMP_EVERY = 4;
const AMPS = 7;
const STRING_Y = 0.16;
const GEM_Y = 0.62;

const INK = 0x08080a;
const VIOLET = 0xa99bff;
const GREEN = 0x4fd6a4;
const RED = 0xff6b78;
const STEEL = 0xc9ccd6;
const AMBER = 0xffb454;
/** The stage warms up with the multiplier: x1, x2, x3, x4. */
const HEAT = [VIOLET, 0x5cc8ff, AMBER, 0xff6fae].map((c) => new Color(c));
const STREAK_LENGTH = 120;

export interface SceneGate {
  beat: number;
  /** Note name on each lane, left to right. */
  names: string[];
  namesShown: boolean;
}

interface GateObject {
  beat: number;
  group: Group;
  gems: Mesh<SphereGeometry, MeshStandardMaterial>[];
  labels: Sprite[];
  frame: MeshBasicMaterial;
  /** Runs 1 to 0 after a hit, while the frame flies open. */
  opening: number;
}

interface ItemObject {
  beat: number;
  lanes: number[];
  mesh: Mesh;
}

/** Shared by every material on the neck, so the whole road leans together. */
const bend = { value: new Vector2() };

/** Curves an object away with distance. The pick itself is where the curve starts. */
function bendMaterial(material: Material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBend = bend;
    shader.vertexShader = `uniform vec2 uBend;\n${shader.vertexShader}`
      .replace("#include <project_vertex>", ShaderChunk.project_vertex)
      .replace(
        "gl_Position = projectionMatrix * mvPosition;",
        "float away = min(0.0, mvPosition.z + 9.0); mvPosition.xy += uBend * away * away; gl_Position = projectionMatrix * mvPosition;",
      );
  };
}

const laneX = (lane: number) => (lane - 2.5) * LANE;

/** Everything drawn in Neck Run. Holds no rules: it is told the beat, the lane and each outcome. */
export class NeckScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(50, 1, 0.1, 260);
  private readonly loader = new TextureLoader();
  private readonly resize: ResizeObserver;

  private readonly wires: InstancedMesh;
  private readonly inlays: InstancedMesh;
  private readonly strings: Mesh<CylinderGeometry, MeshStandardMaterial>[] = [];
  private readonly ring = new Array<number>(6).fill(0);
  private readonly craft = new Group();
  private readonly hull = new Group();
  private readonly glow: Sprite[] = [];
  private amps: InstancedMesh | null = null;
  /** Low light from the front of the stage, in the colour of the streak. */
  private readonly stageLight = new DirectionalLight(VIOLET, 0);
  private gates: GateObject[] = [];
  private readonly labelTextures = new Map<string, Texture>();
  private readonly gemGeometry = new SphereGeometry(0.3, 24, 16);
  private readonly postGeometry = new BoxGeometry(0.07, 2.2, 0.07);
  private readonly beamGeometry = new BoxGeometry(NECK_WIDTH + 0.5, 0.07, 0.07);
  private readonly sparkGeometry = new OctahedronGeometry(0.24);
  private readonly sparkMaterial = new MeshStandardMaterial({ color: AMBER, emissive: AMBER, emissiveIntensity: 0.9, roughness: 0.3 });
  private readonly barGeometry = new BoxGeometry(LANE * 0.98, 0.75, 0.16);
  private readonly barMaterial = new MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.8 });
  private items: ItemObject[] = [];

  private readonly heatColor = new Color(VIOLET);
  private readonly edgeMaterial = new MeshBasicMaterial({ color: VIOLET });
  private readonly beamMaterial = new MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  private beams: InstancedMesh | null = null;
  private readonly streaks: LineSegments<BufferGeometry, LineBasicMaterial>;
  private readonly ringMesh: Mesh<TorusGeometry, MeshBasicMaterial>;
  private backdrop: Mesh<PlaneGeometry, MeshBasicMaterial> | null = null;
  private heat = 0;
  private wave = 0;
  private roll = 0;
  private shake = 0;
  private baseFov = 50;

  private readonly burstPoints: Points<BufferGeometry, PointsMaterial>;
  private readonly sparkVelocity: Vector3[] = [];
  private sparkLife = 0;

  private x = 0;
  private bank = 0;
  private disposed = false;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calm: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(INK);
    this.scene.fog = new Fog(INK, 34, FRETS_AHEAD * FRET * 0.92);

    const pmrem = new PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    room.dispose();
    pmrem.dispose();

    this.scene.add(new AmbientLight(0xffffff, 0.35));
    const key = new DirectionalLight(0xffffff, 1.6);
    key.position.set(-6, 12, 8);
    const rim = new DirectionalLight(VIOLET, 1.1);
    rim.position.set(4, 5, -14);
    this.stageLight.position.set(0, 0.6, 10);
    this.scene.add(key, rim, this.stageLight);

    this.buildNeck();
    this.wires = new InstancedMesh(
      new CylinderGeometry(0.07, 0.07, NECK_WIDTH, 8).rotateZ(Math.PI / 2),
      new MeshStandardMaterial({ color: 0xd9dbe4, metalness: 0.9, roughness: 0.28 }),
      FRETS_AHEAD + FRETS_BEHIND,
    );
    this.inlays = new InstancedMesh(
      new CircleGeometry(0.34, 28).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ color: 0xf1eee6, emissive: 0xf1eee6, emissiveIntensity: 0.18, roughness: 0.4 }),
      (FRETS_AHEAD + FRETS_BEHIND) * 2,
    );
    this.wires.frustumCulled = false;
    this.inlays.frustumCulled = false;
    this.scene.add(this.wires, this.inlays);

    this.craft.add(this.hull);
    this.craft.position.y = 0.95;
    for (const side of [-1, 1]) {
      const flame = new Sprite(
        new SpriteMaterial({ map: this.softDot(), color: VIOLET, blending: AdditiveBlending, depthWrite: false }),
      );
      flame.position.set(side * 0.22, 0.02, 0.85);
      flame.scale.setScalar(0.7);
      this.glow.push(flame);
      this.craft.add(flame);
    }
    this.scene.add(this.craft);

    const count = 36;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(count * 3), 3));
    this.burstPoints = new Points(
      geometry,
      new PointsMaterial({
        size: 0.2,
        map: this.softDot(),
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.burstPoints.frustumCulled = false;
    for (let i = 0; i < count; i++) this.sparkVelocity.push(new Vector3());
    this.scene.add(this.burstPoints);

    // Light streaks either side of the neck. Two identical halves, so the loop never shows.
    const line: number[] = [];
    for (let i = 0; i < 70; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * (NECK_WIDTH / 2 + 1 + Math.random() * 12);
      const y = -2 + Math.random() * 9;
      const z = -Math.random() * STREAK_LENGTH;
      const long = 1.5 + Math.random() * 4;
      for (const copy of [0, -STREAK_LENGTH]) line.push(x, y, z + copy, x, y, z + copy - long);
    }
    const streakGeometry = new BufferGeometry();
    streakGeometry.setAttribute("position", new Float32BufferAttribute(line, 3));
    this.streaks = new LineSegments(
      streakGeometry,
      new LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
    );
    this.streaks.frustumCulled = false;
    this.streaks.visible = !calm;
    this.ringMesh = new Mesh(
      new TorusGeometry(1, 0.035, 8, 48),
      new MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
    );
    this.scene.add(this.streaks, this.ringMesh);
    this.scene.traverse((o) => this.bendObject(o));
    bendMaterial(this.sparkMaterial);
    bendMaterial(this.barMaterial);

    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(canvas);
    this.fit();
  }

  private bendObject(object: Object3D) {
    const material = (object as Partial<Mesh>).material;
    if (material && !Array.isArray(material)) bendMaterial(material);
  }

  /** Throws when WebGL is not available. */
  static async create(canvas: HTMLCanvasElement, options: { calm: boolean }) {
    const scene = new NeckScene(canvas, options.calm);
    try {
      await scene.load();
    } catch (error) {
      scene.dispose();
      throw error;
    }
    return scene;
  }

  private async load() {
    const gltf = new GLTFLoader();
    const [pick, amp, sky] = await Promise.all([
      gltf.loadAsync("/models/neck-run/pick.glb"),
      gltf.loadAsync("/models/neck-run/amp.glb"),
      this.loader.loadAsync("/models/neck-run/sky.webp"),
    ]);
    if (this.disposed) return;

    const hull = firstMesh(pick.scene);
    hull.material = new MeshStandardMaterial({ color: 0x8b7bf0, metalness: 0.55, roughness: 0.28 });
    hull.scale.setScalar(1.7);
    // The model points along +x; the neck runs away along -z.
    hull.rotation.y = Math.PI / 2;
    this.hull.add(hull);

    const cabinet = firstMesh(amp.scene);
    this.amps = new InstancedMesh(
      cabinet.geometry,
      new MeshStandardMaterial({ color: 0x24242b, metalness: 0.1, roughness: 0.6 }),
      AMPS * 2,
    );
    this.amps.frustumCulled = false;
    this.scene.add(this.amps);
    this.bendObject(this.amps);

    // A spotlight shines up from every amp. They come on as the multiplier climbs.
    this.beamMaterial.map = this.softBeam();
    this.beams = new InstancedMesh(new PlaneGeometry(2.6, 22).translate(0, 11, 0), this.beamMaterial, AMPS * 2);
    this.beams.frustumCulled = false;
    this.scene.add(this.beams);
    this.bendObject(this.beams);

    sky.colorSpace = SRGBColorSpace;
    const width = 330;
    this.backdrop = new Mesh(
      new PlaneGeometry(width, (width * 878) / 2048),
      new MeshBasicMaterial({ map: sky, fog: false, depthWrite: false }),
    );
    // The picture's horizon sits 69% of the way down; line it up with the end of the neck.
    this.backdrop.position.set(0, width * (878 / 2048) * 0.19 - 6, -150);
    this.backdrop.renderOrder = -1;
    this.scene.add(this.backdrop);
  }

  private buildNeck() {
    const length = (FRETS_AHEAD + FRETS_BEHIND) * FRET;
    const middle = -length / 2 + FRETS_BEHIND * FRET;
    const board = new Mesh(
      new BoxGeometry(NECK_WIDTH, 0.5, length, 1, 1, 70),
      new MeshStandardMaterial({ color: 0x150b07, roughness: 0.92, metalness: 0 }),
    );
    board.position.set(0, -0.26, middle);
    this.scene.add(board);

    for (const side of [-1, 1]) {
      const edge = new Mesh(new BoxGeometry(0.09, 0.1, length, 1, 1, 70), this.edgeMaterial);
      edge.position.set((side * NECK_WIDTH) / 2, 0.02, middle);
      this.scene.add(edge);
    }

    for (let lane = 0; lane < 6; lane++) {
      const radius = 0.062 - lane * 0.007;
      const string = new Mesh(
        new CylinderGeometry(radius, radius, length, 8, 70).rotateX(Math.PI / 2),
        new MeshStandardMaterial({ color: STEEL, emissive: VIOLET, emissiveIntensity: 0, metalness: 0.85, roughness: 0.3 }),
      );
      string.position.set(laneX(lane), STRING_Y, middle);
      this.strings.push(string);
      this.scene.add(string);
    }
  }

  private softDot() {
    const cached = this.labelTextures.get("•");
    if (cached) return cached;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, "rgba(255,255,255,1)");
    fill.addColorStop(0.35, "rgba(255,255,255,.55)");
    fill.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);
    const texture = new CanvasTexture(c);
    this.labelTextures.set("•", texture);
    return texture;
  }

  private softBeam() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const g = c.getContext("2d")!;
    for (let y = 0; y < 256; y++) {
      const up = 1 - y / 255;
      const half = 5 + up * 26;
      const fill = g.createLinearGradient(32 - half, 0, 32 + half, 0);
      const strength = (1 - up) ** 1.4 * 0.75;
      fill.addColorStop(0, "rgba(255,255,255,0)");
      fill.addColorStop(0.5, `rgba(255,255,255,${strength})`);
      fill.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = fill;
      g.fillRect(32 - half, y, half * 2, 1);
    }
    return new CanvasTexture(c);
  }

  private label(name: string) {
    const cached = this.labelTextures.get(name);
    if (cached) return cached;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.font = `700 84px ${getComputedStyle(document.body).fontFamily}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 12;
    g.lineJoin = "round";
    g.strokeStyle = "#08080a";
    g.strokeText(name, 64, 68);
    g.fillStyle = "#ffffff";
    g.fillText(name, 64, 68);
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    this.labelTextures.set(name, texture);
    return texture;
  }

  addGate({ beat, names, namesShown }: SceneGate) {
    const group = new Group();
    const gems: GateObject["gems"] = [];
    const labels: Sprite[] = [];
    names.forEach((name, lane) => {
      const gem = new Mesh(
        this.gemGeometry,
        new MeshStandardMaterial({ color: VIOLET, emissive: VIOLET, emissiveIntensity: 0.35, metalness: 0.2, roughness: 0.3 }),
      );
      gem.position.set(laneX(lane), GEM_Y, 0);
      const label = new Sprite(new SpriteMaterial({ map: this.label(name), depthTest: false, transparent: true, fog: false }));
      label.position.set(laneX(lane), GEM_Y + 0.72, 0);
      label.scale.setScalar(0.95);
      label.visible = namesShown;
      gems.push(gem);
      labels.push(label);
      group.add(gem, label);
    });
    const frame = new MeshBasicMaterial({ color: this.heatColor, transparent: true });
    const posts = [-1, 1].map((side) => {
      const post = new Mesh(this.postGeometry, frame);
      post.position.set(side * (NECK_WIDTH / 2 + 0.22), 1.1, 0);
      return post;
    });
    const beam = new Mesh(this.beamGeometry, frame);
    beam.position.set(0, 2.2, 0);
    group.add(...posts, beam);
    group.traverse((o) => this.bendObject(o));
    this.scene.add(group);
    this.gates.push({ beat, group, gems, labels, frame, opening: 0 });
  }

  addItem(beat: number, kind: "spark" | "bar", lanes: number[]) {
    for (const lane of lanes) {
      const mesh =
        kind === "spark"
          ? new Mesh(this.sparkGeometry, this.sparkMaterial)
          : new Mesh(this.barGeometry, this.barMaterial);
      mesh.position.set(laneX(lane), kind === "spark" ? GEM_Y : 0.45, 0);
      this.items.push({ beat, lanes: [lane], mesh });
      this.scene.add(mesh);
    }
  }

  /** A spark was caught, so it goes. */
  takeSpark(beat: number, lane: number) {
    const item = this.items.find((i) => i.beat === beat && i.lanes[0] === lane);
    if (item) item.mesh.visible = false;
    if (!this.calm) this.burst(laneX(lane), AMBER, 0.45);
  }

  hitBar(lane: number) {
    this.strings[lane].material.emissive.set(RED);
    this.ring[lane] = 1;
    if (this.calm) return;
    this.shake = 1;
    this.burst(laneX(lane), RED, 1);
  }

  /** Sets how hot the stage is, 0 to 3. Climbing a level earns a barrel roll. */
  setHeat(level: number) {
    if (level > this.heat && !this.calm) this.roll = 1;
    this.heat = level;
  }

  /** Shows the names, lights the right strings, and marks a wrong one. */
  resolveGate(beat: number, lane: number, answers: number[]) {
    const gate = this.gates.find((g) => g.beat === beat);
    if (!gate) return;
    const correct = answers.includes(lane);
    gate.labels.forEach((l) => (l.visible = true));
    gate.gems.forEach((gem, i) => {
      const color = answers.includes(i) ? GREEN : i === lane ? RED : null;
      if (color === null) {
        gem.material.emissiveIntensity = 0.05;
        gem.material.color.set(0x55555f);
        return;
      }
      gem.material.color.set(color);
      gem.material.emissive.set(color);
      gem.material.emissiveIntensity = 1;
    });
    this.strings[lane].material.emissive.set(correct ? GREEN : RED);
    this.ring[lane] = 1;
    gate.frame.color.set(correct ? GREEN : RED);
    if (correct) gate.gems[lane].visible = false;
    if (this.calm) return;
    if (correct) {
      gate.opening = 1;
      this.wave = 1;
      this.ringMesh.position.set(laneX(lane), GEM_Y + 0.2, 0);
      this.burst(laneX(lane), GREEN, 1);
    } else this.shake = 1;
  }

  private burst(x: number, color: number, force: number) {
    const position = this.burstPoints.geometry.getAttribute("position");
    this.sparkVelocity.forEach((v, i) => {
      position.setXYZ(i, x, GEM_Y, 0);
      v.set((Math.random() - 0.5) * 9, Math.random() * 7 + 1, Math.random() * 5).multiplyScalar(force);
    });
    position.needsUpdate = true;
    this.burstPoints.material.color.set(color);
    this.sparkLife = force;
  }

  /** Draws one frame. `beat` is fractional; whole beats are the middle of a fret. */
  render(beat: number, lane: number, seconds: number) {
    const dt = Math.min(seconds, 0.05);
    const target = laneX(lane);
    const before = this.x;
    this.x = MathUtils.damp(this.x, target, 13, dt);
    this.craft.position.x = this.x;
    if (!this.calm) {
      const speed = dt > 0 ? (this.x - before) / dt : 0;
      this.bank = MathUtils.damp(this.bank, MathUtils.clamp(-speed * 0.055, -0.6, 0.6), 12, dt);
      this.roll = Math.max(0, this.roll - dt * 1.7);
      const turn = 1 - this.roll;
      this.hull.rotation.z = this.bank + (this.roll > 0 ? turn * turn * (3 - 2 * turn) * Math.PI * 2 : 0);
      this.craft.position.y = 0.95 + Math.sin(beat * Math.PI) * 0.05;
    }
    const pulse = this.calm ? 0 : (1 - (((beat % 1) + 1) % 1)) ** 3;
    for (const flame of this.glow) flame.scale.setScalar(0.6 + pulse * 0.45 + this.heat * 0.14);

    this.warmStage(beat, pulse, dt);
    this.placeNeck(beat);
    this.placeAmps(beat, pulse);

    this.gates = this.gates.filter((gate) => {
      const z = (beat - gate.beat) * FRET;
      gate.group.position.z = z;
      if (gate.opening > 0) {
        gate.opening = Math.max(0, gate.opening - dt * 2.4);
        gate.frame.opacity = gate.opening;
      }
      if (z < FRETS_BEHIND * FRET) return true;
      this.removeGate(gate);
      return false;
    });
    this.items = this.items.filter(({ beat: at, mesh }) => {
      mesh.position.z = (beat - at) * FRET;
      if (mesh.geometry === this.sparkGeometry && !this.calm) mesh.rotation.y = beat * 2.4 + at;
      if (mesh.position.z < FRETS_BEHIND * FRET) return true;
      this.scene.remove(mesh);
      return false;
    });

    this.strings.forEach((s, i) => {
      this.ring[i] = Math.max(0, this.ring[i] - dt * 1.6);
      const resting = i === lane ? 0.5 : 0;
      if (this.ring[i] === 0) s.material.emissive.set(VIOLET);
      s.material.emissiveIntensity = Math.max(resting, this.ring[i] * 2.2);
      s.position.x = laneX(i) + (this.calm ? 0 : Math.sin(beat * 90) * this.ring[i] * 0.04);
    });

    if (this.sparkLife > 0) {
      this.sparkLife = Math.max(0, this.sparkLife - dt * 1.7);
      const position = this.burstPoints.geometry.getAttribute("position");
      this.sparkVelocity.forEach((v, i) => {
        v.y -= 11 * dt;
        position.setXYZ(i, position.getX(i) + v.x * dt, position.getY(i) + v.y * dt, position.getZ(i) + v.z * dt);
      });
      position.needsUpdate = true;
    }
    this.burstPoints.material.opacity = this.sparkLife;

    this.camera.position.x = this.calm ? 0 : MathUtils.damp(this.camera.position.x, this.x * 0.3, 4, dt);
    this.shake = Math.max(0, this.shake - dt * 2.6);
    const jolt = this.shake * this.shake * 0.35;
    this.camera.position.y = 4.3 + (jolt ? Math.sin(beat * 71) * jolt : 0);
    this.camera.lookAt(this.camera.position.x * 0.8 + (jolt ? Math.sin(beat * 97) * jolt : 0), 0.9, -11);
    if (!this.calm) {
      this.camera.rotateZ(bend.value.x * 22);
      const fov = this.baseFov + this.heat * 3 + this.wave * 2.5;
      if (Math.abs(fov - this.camera.fov) > 0.01) {
        this.camera.fov = MathUtils.damp(this.camera.fov, fov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  /** Everything that answers to the streak: colour, lights, streaks, and how hard the road winds. */
  private warmStage(beat: number, pulse: number, dt: number) {
    this.heatColor.lerp(HEAT[this.heat], 1 - Math.exp(-4 * dt));
    this.edgeMaterial.color.copy(this.heatColor);
    for (const flame of this.glow) flame.material.color.copy(this.heatColor);
    this.beamMaterial.color.copy(this.heatColor);
    this.beamMaterial.opacity = MathUtils.damp(this.beamMaterial.opacity, this.heat * 0.2 + (this.heat ? pulse * 0.12 : 0), 7, dt);
    this.stageLight.color.copy(this.heatColor);
    this.stageLight.intensity = this.heat * (0.7 + pulse * 1.6);
    if (this.backdrop) {
      const lift = 1 + this.heat * 0.14 + (this.heat ? pulse * 0.1 : 0);
      this.backdrop.material.color.setRGB(1, 1, 1).lerp(this.heatColor, this.heat * 0.16).multiplyScalar(lift);
    }
    if (this.calm) return;

    bend.value.set(
      (Math.sin(beat * 0.11) * 0.6 + Math.sin(beat * 0.047 + 1) * 0.4) * Math.min(1, beat / 16) * 0.0021,
      Math.sin(beat * 0.083) * Math.min(1, beat / 16) * 0.0005,
    );
    this.streaks.position.z = (((beat * FRET * 1.5) % STREAK_LENGTH) + STREAK_LENGTH) % STREAK_LENGTH;
    this.streaks.material.color.copy(this.heatColor);
    this.streaks.material.opacity = 0.16 + this.heat * 0.2;

    this.wave = Math.max(0, this.wave - dt * 2);
    this.ringMesh.scale.setScalar(0.5 + (1 - this.wave) * 5);
    this.ringMesh.material.opacity = this.wave * this.wave;
  }

  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly at = new Vector3();
  private readonly size = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly forward = new Vector3(0, 0, 1);

  private placeNeck(beat: number) {
    const first = Math.floor(beat) - FRETS_BEHIND + 1;
    let dot = 0;
    for (let i = 0; i < FRETS_AHEAD + FRETS_BEHIND; i++) {
      const b = first + i;
      this.matrix.makeTranslation(0, 0.05, (beat - b - 0.5) * FRET);
      this.wires.setMatrixAt(i, this.matrix);

      const fret = fretAtBeat(b);
      const z = (beat - b) * FRET;
      const spots = fret === 12 ? [-LANE * 1, LANE * 1] : [3, 5, 7, 9].includes(fret) ? [0] : [];
      for (const x of spots) {
        this.matrix.makeTranslation(x, 0.005, z);
        this.inlays.setMatrixAt(dot++, this.matrix);
      }
    }
    this.inlays.count = dot;
    this.wires.instanceMatrix.needsUpdate = true;
    this.inlays.instanceMatrix.needsUpdate = true;
  }

  private placeAmps(beat: number, pulse: number) {
    if (!this.amps) return;
    const first = Math.floor(beat / AMP_EVERY) * AMP_EVERY;
    const size = 5.4 * (1 + pulse * 0.025);
    for (let i = 0; i < AMPS; i++) {
      const z = (beat - (first + i * AMP_EVERY)) * FRET;
      [-1, 1].forEach((side, j) => {
        this.at.set(side * (NECK_WIDTH / 2 + 4.6), 1.6, z);
        // The model's speakers face +x. Turn each stack toward the player.
        this.turn.setFromAxisAngle(this.up, side < 0 ? -0.55 : Math.PI + 0.55);
        this.size.setScalar(size);
        this.amps!.setMatrixAt(i * 2 + j, this.matrix.compose(this.at, this.turn, this.size));

        const sway = this.calm ? 0.18 : 0.18 + Math.sin(beat * 0.8 + (first / AMP_EVERY + i) * 1.3) * 0.32;
        this.at.y = 3.6;
        this.turn.setFromAxisAngle(this.forward, side * sway);
        this.beams?.setMatrixAt(i * 2 + j, this.matrix.compose(this.at, this.turn, this.size.setScalar(1)));
      });
    }
    this.amps.instanceMatrix.needsUpdate = true;
    if (this.beams) this.beams.instanceMatrix.needsUpdate = true;
  }

  /** The lane under a point on screen, measured where the pick flies. */
  laneAt(clientX: number) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = ((clientX - rect.left) / rect.width) * 2 - 1;
    let best = 0;
    let distance = Infinity;
    for (let lane = 0; lane < 6; lane++) {
      this.at.set(laneX(lane), 0.95, 0).project(this.camera);
      const d = Math.abs(this.at.x - ndc);
      if (d < distance) {
        distance = d;
        best = lane;
      }
    }
    return best;
  }

  private fit() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Keep the whole neck in view on narrow screens by widening the vertical angle.
    // With reduced motion the camera never follows the pick, so the outer strings need more room.
    const across = MathUtils.degToRad(this.calm ? 55 : 50);
    const needed = MathUtils.radToDeg(2 * Math.atan(Math.tan(across / 2) / this.camera.aspect));
    this.baseFov = MathUtils.clamp(needed, 46, this.calm ? 96 : 82);
    this.camera.fov = this.baseFov;
    this.camera.position.set(this.camera.position.x, 4.3, 8.2);
    this.camera.updateProjectionMatrix();
  }

  private removeGate(gate: GateObject) {
    this.scene.remove(gate.group);
    gate.frame.dispose();
    gate.gems.forEach((g) => g.material.dispose());
    gate.labels.forEach((l) => l.material.dispose());
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.resize.disconnect();
    this.scene.traverse((object: Object3D) => {
      const mesh = object as Partial<Mesh>;
      mesh.geometry?.dispose();
      const materials = ([] as Material[]).concat(mesh.material ?? []);
      for (const m of materials) {
        (m as MeshBasicMaterial).map?.dispose();
        m.dispose();
      }
      if (object instanceof InstancedMesh) object.dispose();
    });
    this.labelTextures.forEach((t) => t.dispose());
    this.gemGeometry.dispose();
    this.postGeometry.dispose();
    this.beamGeometry.dispose();
    this.sparkGeometry.dispose();
    this.sparkMaterial.dispose();
    this.barGeometry.dispose();
    this.barMaterial.dispose();
    bend.value.set(0, 0);
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}

function firstMesh(root: Object3D): Mesh {
  let found: Mesh | null = null;
  root.traverse((o) => {
    if (!found && o instanceof Mesh) found = o;
  });
  if (!found) throw new Error("The model has no mesh");
  return found;
}
