import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// A slowly coasting globe of curved, rounded tiles, each showing one trending
// title's backdrop. Drag to spin and tilt; scrolling the page nudges it round.
// `items` come from /api/v1/public/showcase: { id, title, backdrop }.

const IMG_BASE = "https://image.tmdb.org/t/p/w300";
const BACKDROP_ASPECT = 16 / 9;

const BANDS = [11, 14, 17, 21, 24, 21, 17, 14, 11]; // band heights in degrees, top to bottom
const GAP = 2.1; // degrees between bands and between tiles
const BASE_TILT = 0.2;
const MAX_SPIN = 6;
const DEG = Math.PI / 180;

const INTRO_SECONDS = 1.1;
const RING_STAGGER = 0.2;
const RING_SWEEP = 0.42;
const TILE_FADE = 0.5;

const vertexShader = /* glsl */ `
	varying vec2 vUv;
	varying float vFacing;
	void main() {
		vUv = uv;
		vec4 mv = modelViewMatrix * vec4(position, 1.0);
		vec3 n = normalize(normalMatrix * normal);
		vFacing = clamp(dot(n, normalize(-mv.xyz)), 0.0, 1.0);
		gl_Position = projectionMatrix * mv;
	}
`;

const fragmentShader = /* glsl */ `
	uniform sampler2D uMap;
	uniform vec4 uRect;
	uniform float uAspect;
	uniform float uOpacity;
	uniform float uHover;
	uniform vec3 uPaper;
	varying vec2 vUv;
	varying float vFacing;

	float sdRoundRect(vec2 p, vec2 b, float r) {
		vec2 q = abs(p) - b + r;
		return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
	}

	void main() {
		vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
		float d = sdRoundRect(p, vec2(uAspect * 0.5, 0.5), 0.085);
		float fw = fwidth(d) * 1.2;
		float mask = 1.0 - smoothstep(-fw, fw, d);

		vec3 col = texture2D(uMap, uRect.xy + vUv * uRect.zw).rgb;
		// Tiles near the silhouette wash out into the page, like a printed sphere.
		float rim = pow(1.0 - vFacing, 2.2) * 0.62 * (1.0 - uHover);
		col = mix(col, uPaper, rim);
		col *= 1.0 + uHover * 0.08;

		float a = mask * uOpacity;
		if (a < 0.003) discard;
		gl_FragColor = vec4(col * a, a);
	}
`;

// Park–Miller, so the collage is the same on every visit.
function makeRandom(seed) {
	let s = seed;
	return () => {
		s = (s * 16807) % 2147483647;
		return s / 2147483647;
	};
}

function layoutTiles() {
	const random = makeRandom(20261113);
	const total = BANDS.reduce((a, b) => a + b, 0) + GAP * (BANDS.length - 1);
	let top = (180 - total) / 2;
	const tiles = [];

	BANDS.forEach((h, ring) => {
		const centre = top + h / 2;
		const sin = Math.sin(centre * DEG);
		const widths = [];
		const gap = GAP / sin;
		let sum = 0;
		while (sum < 360) {
			const w = (h * (0.82 + random() * 0.62)) / sin;
			widths.push(w);
			sum += w + gap;
		}
		const k = 360 / sum;
		let lon = random() * 360;

		widths.forEach((w, i) => {
			let t0 = top;
			let th = h;
			if (random() < 0.45) {
				const cut = random() * 0.2 * h;
				th = h - cut;
				if (random() < 0.5) t0 = top + cut;
			}
			tiles.push({ ring, indexInRing: i, ringSize: widths.length, lon, width: w * k, thetaStart: t0, thetaLength: th });
			lon += (w + gap) * k;
		});
		top += h + GAP;
	});
	return tiles;
}

function readPaperColour(el) {
	const rgb = getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || [239, 239, 239];
	return new THREE.Vector3(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
}

const easeOutCubic = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

const PosterGlobe = ({ items, onSelect, className = "" }) => {
	const wrapRef = useRef(null);
	const canvasRef = useRef(null);
	const paperRef = useRef(null);
	const [hovered, setHovered] = useState(null);
	const [noWebGL, setNoWebGL] = useState(false);

	useEffect(() => {
		if (!items?.length) return;
		const wrap = wrapRef.current;
		const canvas = canvasRef.current;
		const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		let renderer;
		try {
			renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
		} catch {
			setNoWebGL(true);
			return;
		}
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

		const scene = new THREE.Scene();
		const fov = 2 * Math.asin(1 / 3.7) * (180 / Math.PI) * 1.015;
		const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 10);
		camera.position.z = 3.7;

		const group = new THREE.Group();
		group.rotation.x = BASE_TILT;
		group.rotation.y = -0.6;
		scene.add(group);

		// One shared uniform object, so a theme switch recolours every tile at once.
		const paper = { value: readPaperColour(paperRef.current) };

		const loader = new THREE.TextureLoader();
		loader.setCrossOrigin("anonymous");
		let loaded = 0;
		let introStart = null;
		const startIntro = () => {
			if (introStart === null) introStart = performance.now();
		};
		const textures = items.map((item) =>
			loader.load(IMG_BASE + item.backdrop, () => {
				loaded += 1;
				if (loaded === items.length) startIntro();
			}, undefined, () => {
				loaded += 1;
				if (loaded === items.length) startIntro();
			})
		);
		textures.forEach((t) => {
			t.minFilter = THREE.LinearMipmapLinearFilter;
			t.anisotropy = renderer.capabilities.getMaxAnisotropy();
		});
		const safety = setTimeout(startIntro, 4000);

		const tiles = layoutTiles();
		const lastRing = BANDS.length - 1;
		const meshes = tiles.map((tile, n) => {
			const phiLength = tile.width * DEG;
			const thetaLength = tile.thetaLength * DEG;
			const geometry = new THREE.SphereGeometry(
				1,
				Math.max(6, Math.ceil(tile.width / 3)),
				Math.max(6, Math.ceil(tile.thetaLength / 3)),
				tile.lon * DEG,
				phiLength,
				tile.thetaStart * DEG,
				thetaLength
			);
			const mid = (tile.thetaStart + tile.thetaLength / 2) * DEG;
			const aspect = (phiLength * Math.sin(mid)) / thetaLength;

			// Centre-crop the backdrop to the tile's shape, with a small inset.
			const inset = 0.02;
			let w = 1 - inset * 2;
			let h = 1 - inset * 2;
			if (aspect < BACKDROP_ASPECT) w *= aspect / BACKDROP_ASPECT;
			else h *= BACKDROP_ASPECT / aspect;

			const itemIndex = n % items.length;
			const material = new THREE.ShaderMaterial({
				vertexShader,
				fragmentShader,
				transparent: true,
				depthWrite: true,
				side: THREE.FrontSide,
				premultipliedAlpha: true,
				uniforms: {
					uMap: { value: textures[itemIndex] },
					uRect: { value: new THREE.Vector4((1 - w) / 2, (1 - h) / 2, w, h) },
					uAspect: { value: aspect },
					uOpacity: { value: reduceMotion ? 1 : 0 },
					uHover: { value: 0 },
					uPaper: paper,
				},
			});
			const mesh = new THREE.Mesh(geometry, material);
			mesh.userData = {
				item: items[itemIndex],
				delay: (lastRing - tile.ring) * RING_STAGGER + (tile.indexInRing / tile.ringSize) * RING_SWEEP,
			};
			if (!reduceMotion) mesh.scale.setScalar(0.9);
			group.add(mesh);
			return mesh;
		});
		const buildEnd = lastRing * RING_STAGGER + RING_SWEEP + TILE_FADE;

		// ---- motion state ----
		let velocity = 0;
		let tilt = BASE_TILT;
		let dragging = false;
		let dragVel = 0;
		let lastX = 0;
		let lastY = 0;
		let lastMoveT = 0;
		let visible = true;
		let introDone = reduceMotion;
		let hoverMesh = null;

		const resize = () => {
			const size = wrap.clientWidth;
			renderer.setSize(size, size, false);
			camera.aspect = 1;
			camera.updateProjectionMatrix();
		};
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(wrap);

		// ---- hover: find the front-most tile under the pointer ----
		const raycaster = new THREE.Raycaster();
		const pointer = new THREE.Vector2();
		const pick = (e) => {
			const r = canvas.getBoundingClientRect();
			pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
			raycaster.setFromCamera(pointer, camera);
			const hit = raycaster.intersectObjects(meshes, false)[0];
			return hit && hit.face.normal ? hit.object : null;
		};
		const setHover = (mesh) => {
			if (mesh === hoverMesh) return;
			if (hoverMesh) hoverMesh.material.uniforms.uHover.value = 0;
			hoverMesh = mesh;
			if (mesh) mesh.material.uniforms.uHover.value = 1;
			canvas.style.cursor = dragging ? "grabbing" : mesh ? "pointer" : "grab";
			setHovered(mesh ? mesh.userData.item : null);
		};

		// ---- drag ----
		let downX = 0;
		let downY = 0;
		const onDown = (e) => {
			dragging = true;
			canvas.setPointerCapture(e.pointerId);
			canvas.style.cursor = "grabbing";
			velocity = 0;
			dragVel = 0;
			lastX = downX = e.clientX;
			lastY = downY = e.clientY;
			lastMoveT = performance.now();
		};
		const onMove = (e) => {
			if (!dragging) {
				if (e.pointerType === "mouse") setHover(pick(e));
				return;
			}
			const k = 2.6 / wrap.clientWidth;
			const dx = e.clientX - lastX;
			const dy = e.clientY - lastY;
			const now = performance.now();
			const dt = Math.max((now - lastMoveT) / 1000, 1 / 240);
			group.rotation.y += dx * k;
			tilt = Math.min(0.75, Math.max(-0.55, tilt + dy * k * 0.8));
			dragVel = dragVel * 0.6 + ((dx * k) / dt) * 0.4;
			lastX = e.clientX;
			lastY = e.clientY;
			lastMoveT = now;
		};
		const onUp = (e) => {
			if (!dragging) return;
			dragging = false;
			canvas.releasePointerCapture?.(e.pointerId);
			const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
			if (moved < 5) {
				// A click, not a drag: open the tile under the pointer.
				const mesh = pick(e);
				if (mesh && onSelect) onSelect(mesh.userData.item);
			} else {
				velocity = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, dragVel));
			}
			canvas.style.cursor = hoverMesh ? "pointer" : "grab";
		};
		const onLeave = () => !dragging && setHover(null);
		canvas.addEventListener("pointerdown", onDown);
		canvas.addEventListener("pointermove", onMove);
		canvas.addEventListener("pointerup", onUp);
		canvas.addEventListener("pointercancel", onUp);
		canvas.addEventListener("pointerleave", onLeave);

		// ---- scroll spins it ----
		let lastScroll = window.scrollY;
		const onScroll = () => {
			const y = window.scrollY;
			if (!reduceMotion) velocity = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, velocity + (y - lastScroll) * 0.0042));
			lastScroll = y;
		};
		window.addEventListener("scroll", onScroll, { passive: true });

		// ---- theme switch: re-read the page colour ----
		const mo = new MutationObserver(() => {
			paper.value = readPaperColour(paperRef.current);
		});
		mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

		// ---- render only while on screen (except during the intro) ----
		const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: "120px" });
		io.observe(wrap);

		let raf;
		let last = performance.now();
		const frame = (now) => {
			raf = requestAnimationFrame(frame);
			const dt = Math.min((now - last) / 1000, 1 / 20);
			last = now;
			if (!visible && introDone) return;

			if (!reduceMotion && introStart !== null && !introDone) {
				const t = (now - introStart) / 1000;
				const p = easeOutCubic(t / INTRO_SECONDS);
				const s = 0.42 + 0.58 * p;
				group.scale.set(s, s * (0.22 + 0.78 * p), s);
				group.position.y = -(1 - p) * 0.62;
				group.rotation.y += (1 - p) * (1 - p) * 2.6 * dt;
				meshes.forEach((mesh) => {
					const q = easeOutCubic((t - mesh.userData.delay) / TILE_FADE);
					mesh.material.uniforms.uOpacity.value = q;
					mesh.scale.setScalar(0.9 + 0.1 * q);
				});
				if (t > Math.max(INTRO_SECONDS, buildEnd)) {
					meshes.forEach((mesh) => {
						mesh.material.uniforms.uOpacity.value = 1;
						mesh.scale.setScalar(1);
					});
					group.scale.set(1, 1, 1);
					group.position.y = 0;
					introDone = true;
				}
			} else if (!reduceMotion && introStart === null) {
				group.scale.set(0.42, 0.42 * 0.22, 0.42);
				group.position.y = -0.62;
			}

			if (!dragging) {
				group.rotation.y += velocity * dt;
				velocity *= Math.exp(-2.6 * dt);
				tilt += (BASE_TILT - tilt) * (1 - Math.exp(-2.2 * dt));
			}
			group.rotation.x = tilt;
			renderer.render(scene, camera);
		};
		raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(safety);
			ro.disconnect();
			io.disconnect();
			mo.disconnect();
			window.removeEventListener("scroll", onScroll);
			canvas.removeEventListener("pointerdown", onDown);
			canvas.removeEventListener("pointermove", onMove);
			canvas.removeEventListener("pointerup", onUp);
			canvas.removeEventListener("pointercancel", onUp);
			canvas.removeEventListener("pointerleave", onLeave);
			meshes.forEach((m) => {
				m.geometry.dispose();
				m.material.dispose();
			});
			textures.forEach((t) => t.dispose());
			renderer.dispose();
		};
	}, [items, onSelect]);

	return (
		<div ref={wrapRef} className={`relative aspect-square ${className}`}>
			{/* Invisible probe: its computed background is the page colour the rim fades into. */}
			<span ref={paperRef} className='pointer-events-none absolute size-0 bg-surface-page' aria-hidden='true' />
			{noWebGL ? (
				<div className='absolute inset-0 rounded-full bg-surface-raised' aria-hidden='true' />
			) : (
				<canvas
					ref={canvasRef}
					className='absolute inset-0 size-full cursor-grab touch-pan-y'
					role='img'
					aria-label="A turning globe of this week's trending movies and TV shows. Drag to spin it."
				/>
			)}
			<p
				className={`pointer-events-none absolute bottom-[8%] left-1/2 max-w-[80%] -translate-x-1/2 truncate rounded-full bg-surface-card px-4 py-2 text-sm font-semibold text-ink-strong shadow-md transition-opacity duration-fast ${
					hovered ? "opacity-100" : "opacity-0"
				}`}
				aria-hidden='true'
			>
				{hovered?.title || " "}
			</p>
		</div>
	);
};

export default PosterGlobe;
