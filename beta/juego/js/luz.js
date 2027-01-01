// STYLE.BOLT: Iquique · luz.js 2.0 (beta 15.9: rebote del sol, cielo y faroles en Plaza Prat y Baquedano; beta 15.3) · SOL EN TODA LA CIUDAD Y AIRE
// 1) Sombra lejana: un segundo mapa de sombras cubre las cuadras que rodean al personaje. Solo contiene lo que no se mueve
//    (edificios, casas, árboles) y se vuelve a dibujar cuando cambia el lugar o el sol, no en cada cuadro.
// 2) Aire: bruma leve que crece con la distancia y toma el color del sol cuando se mira hacia él.
// Se cambian los trozos de sombreador de three.js antes de que se compile el primer material.
import * as THREE from 'three';
const C = THREE.ShaderChunk;
{ const a = C.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), p = a.indexOf('#pragma unroll_loop_start', i), f = '#pragma unroll_loop_end', q = a.indexOf(f, p) + f.length;
  if (i > 0 && p > i && q > p) C.lights_fragment_begin = a.slice(0, p) + `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
	directionalLight = directionalLights[ 0 ];
	getDirectionalLightInfo( directionalLight, directLight );
	if ( directLight.visible && receiveShadow ) {
		vec3 sbQ = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
		vec2 sbE = abs( sbQ.xy - .5 ); float sbK = smoothstep( .42, .485, max( sbE.x, sbE.y ) ), sbS = 1.;
		if ( sbK < 1. ) { directionalLightShadow = directionalLightShadows[ 0 ]; sbS = getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] ); }
		if ( sbK > 0. ) { directionalLightShadow = directionalLightShadows[ 1 ]; sbS = mix( sbS, getShadow( directionalShadowMap[ 1 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 1 ] ), sbK ); }
		directLight.color *= sbS;
	}
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#else
	` + a.slice(p, q) + '\n#endif\n' + a.slice(q);
  else console.warn('luz: sombra lejana no disponible'); }
C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `
	fogFactor = max( fogFactor, .42 * ( 1. - exp( - vFogDepth * .00055 ) ) );
	vec3 sbF = fogColor;
	#if defined( RE_Direct ) && NUM_DIR_LIGHTS > 0
		vec3 sbC = directionalLights[ 0 ].color; float sbA = max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0. );
		sbF += sbC * ( .05 * pow( sbA, 3. ) + .14 * pow( sbA, 16. ) );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, sbF, fogFactor );`);

// 3) Luz indirecta (15.9): en Plaza Prat y el Paseo Baquedano, una malla de puntos cada 1,75 m guarda cuánto cielo se ve,
//    cuánta luz del sol rebota de muros y suelo (mañana, día y tarde) y cuánto llega de los faroles, con sus sombras.
//    Se calculó antes con la geometría del propio juego (scripts/luz/) y aquí solo se consulta: vale para todo lo que pasa por ahí.
const NP = 9, NS = 5, vacia = new THREE.Data3DTexture(new Uint8Array([255, 128, 128, 128]), 1, 1, 1); vacia.needsUpdate = true;
export const LZ = { tex: { value: vacia }, a: { value: new THREE.Vector4(0, 0, 0, 0) }, b: { value: new THREE.Vector4(1, 2, 0, 0) }, nivel: 2, listo: false, falla: null };
const NIV = [[0, 0, 0], [.75, .65, .8], [1, 1, 1], [1, 1.4, 1.25]]; // sombra del cielo, rebote, faroles
const SOL = [[-.35, .85, .4], [-.9, .2, .36], [.85, .2, .3]].map(v => new THREE.Vector3(...v).normalize());
C.lights_pars_begin += `
uniform highp sampler3D sbLuz; uniform vec4 sbLa, sbLb;
vec4 sbCapa( vec3 q, float s ) { return texture( sbLuz, vec3( q.x, q.z, ( q.y + ${NP}. * s ) / ${NP * NS}. ) ); }`;
C.lights_fragment_begin += `
float sbCielo = 1., sbBrillo = 1.;
#if defined( RE_IndirectDiffuse ) && NUM_HEMI_LIGHTS > 0 && NUM_DIR_LIGHTS > 0
	if ( sbLa.x > 0. ) {
		vec3 sbN = inverseTransformDirection( geometryNormal, viewMatrix ), sbP = cameraPosition - ( vec4( vViewPosition, 0. ) * viewMatrix ).xyz;
		vec3 sbQ3 = ( sbP + sbN * .7 - vec3( - 64., 3.4, - 70. ) ) / vec3( 168., 14.4, 980. );
		vec2 sbO = smoothstep( vec2( .5 ), vec2( .5 ) - vec2( .06, .012 ), abs( sbQ3.xz - .5 ) );
		float sbM = sbLa.x * sbO.x * sbO.y * ( 1. - smoothstep( 1., 1.35, sbQ3.y ) );
		if ( sbM > 0. ) {
			sbQ3.y = clamp( sbQ3.y * ${NP}., .5, ${NP}. - .5 );
			vec4 sbS = sbCapa( sbQ3, 0. ); float sbV = clamp( sbS.r + dot( ( sbS.gba - .50196 ) / .45, sbN ), 0., 1. );
			vec3 sbE = hemisphereLights[ 0 ].skyColor * sbV * sbLb.z + hemisphereLights[ 0 ].groundColor * ( 1. - sbV ) * min( 1., .22 + sbS.r * 1.1 );
			vec3 sbB = vec3( 0. );
			if ( sbLa.y > 0. ) { vec4 t = sbCapa( sbQ3, sbLb.x ); sbB += t.rgb * t.rgb * max( 0., 1. + ( t.a - .50196 ) * 4. * sbN.y ) * sbLa.y; }
			if ( sbLa.z > 0. ) { vec4 t = sbCapa( sbQ3, sbLb.y ); sbB += t.rgb * t.rgb * max( 0., 1. + ( t.a - .50196 ) * 4. * sbN.y ) * sbLa.z; }
			sbE += sbB * .5 * directionalLights[ 0 ].color;
			if ( sbLa.w > 0. ) { vec4 t = sbCapa( sbQ3, 4. ); sbE += vec3( 1., .68, .37 ) * ( t.r * t.r * .2 * ( .6 + max( 0., 1. + dot( ( t.gba - .50196 ) / .24, sbN ) ) ) * sbLa.w ); }
			#ifndef STANDARD
			sbE *= sbLb.w;
			#endif
			irradiance = mix( irradiance, sbE, sbM );
			sbCielo = mix( 1., clamp( ( sbV + .04 ) / ( .54 + .5 * sbN.y ), 0., 1. ), sbM ); sbBrillo = mix( 1., smoothstep( - .05, .42, sbS.r ), sbM );
		}
	}
#endif
`;
C.lights_fragment_maps += `
#if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP ) && defined( STANDARD )
	iblIrradiance *= sbCielo;
#endif
#if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP ) && defined( STANDARD )
	radiance *= sbBrillo;
#endif
`;
// cada material recibe los mismos valores, también los que ya cambian su propio sombreador
{ const base = THREE.Material.prototype.onBeforeCompile, K = Symbol('sb'); Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', { configurable: true,
  get() { return this[K] || nada; }, set(f) { const w = function (s, r) { s.uniforms.sbLuz = LZ.tex; s.uniforms.sbLa = LZ.a; s.uniforms.sbLb = LZ.b; return f.call(this, s, r); }; w.toString = () => f.toString(); this[K] = w; } });
  const nada = function (s, r) { s.uniforms.sbLuz = LZ.tex; s.uniforms.sbLa = LZ.a; s.uniforms.sbLb = LZ.b; }; nada.toString = () => base.toString(); }
LZ.carga = async function (url) { try {
  const im = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('no llegó ' + url)); i.src = url; });
  const X = 96, Z = 560, W = im.width, c = document.createElement('canvas'); c.width = W; c.height = Z; const g = c.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(X * Z * NP * NS * 4);
  const fila = k => { g.drawImage(im, 0, -k * Z); return g.getImageData(0, 0, W, Z).data; };
  for (let k = 0; k < NS + 2; k++) { const d = fila(k); for (let z = 0; z < Z; z++) for (let y = 0; y < NP; y++) for (let x = 0; x < X; x++) { const i = (z * W + y * X + x) * 4;
    if (k < NS) { const o = (((k * NP + y) * Z + z) * X + x) * 4; D[o] = d[i]; D[o + 1] = d[i + 1]; D[o + 2] = d[i + 2]; } else for (let q = 0; q < 3 && (k - NS) * 3 + q < NS; q++) D[(((((k - NS) * 3 + q) * NP + y) * Z + z) * X + x) * 4 + 3] = d[i + q]; }
    await new Promise(r => setTimeout(r)); }
  const t = new THREE.Data3DTexture(D, X, Z, NP * NS); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.onUpdate = () => { t.onUpdate = null; t.source.data = { data: null, width: X, height: Z, depth: NP * NS }; }; c.width = c.height = 0; im.src = ''; t.needsUpdate = true; LZ.tex.value = t; LZ.listo = true;
} catch (e) { LZ.falla = e.message; console.warn('[luz]', e.message); } };
// d: dirección del sol; noche: 0..1
LZ.pon = function (d, noche, on = true) { const N = NIV[LZ.nivel] || NIV[2]; if (!on || !LZ.listo || !N[0]) { LZ.a.value.x = 0; return; }
  const w = SOL.map(v => Math.max(0, 1 - Math.acos(Math.min(1, Math.max(-1, v.dot(d)))) / .87)), o = [0, 1, 2].sort((a, b) => w[b] - w[a]), s = w[o[0]] + w[o[1]] || 1, sol = Math.max(0, Math.min(1, (1 - noche) / .35)) * N[1] * LZ.rebote;
  const f = Math.max(0, Math.min(1, (noche - .4) / .35)), b = w[o[1]] / s < .04 ? 0 : w[o[1]] / s; LZ.b.value.set(o[0] + 1, o[1] + 1, LZ.cielo * (1 - noche) + .8 * noche, 1 + (LZ.mate - 1) * (1 - noche)); LZ.a.value.set(N[0], sol * (1 - b), sol * b, f * N[2] * LZ.farol); };
LZ.farol = 44; LZ.cielo = 1.3; LZ.mate = 1.4; LZ.rebote = 2.5;

export class SolLejos {
  constructor(scene, sun, renderer, touch) {
    this.scene = scene; this.sun = sun; this.r = renderer; this.ext = touch ? 260 : 420; this.dir = new THREE.Vector3(); this.c = new THREE.Vector3(1e9, 0, 0); this.t = 9; this.on = true; this.n = 0; this.mov = [];
    const l = this.l = new THREE.DirectionalLight(0xffffff, 0), s = l.shadow; l.castShadow = true; s.mapSize.setScalar(touch ? 1024 : 2048); s.autoUpdate = false; s.bias = -.0006; s.normalBias = touch ? .5 : .7;
    const k = s.camera; k.left = k.bottom = -this.ext; k.right = k.top = this.ext; k.near = 1; k.far = 2400; scene.add(l, l.target);
  }
  set(on) { if (this.on === on) return; this.on = on; this.l.castShadow = on; this.t = 9; this.c.x = 1e9; if (!on && this.l.shadow.map) { this.l.shadow.map.dispose(); this.l.shadow.map = null; } }
  // lo que se mueve o es chico no entra: dejaría una sombra pegada en el suelo
  lista() { const L = this.mov = []; this.scene.traverse(o => { if (!o.castShadow || !o.isMesh) return; let fijo; if (o.isSkinnedMesh) fijo = false; else if (o.isInstancedMesh) fijo = o.instanceMatrix.version < 2; else { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); fijo = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > 9; } if (!fijo) L.push(o); }); }
  // se llama justo antes de dibujar el cuadro; devuelve la función que deja todo como estaba
  antes(dt, x, y, z, d) {
    if (!this.on) return null; this.t += dt; const lejos = Math.hypot(x - this.c.x, z - this.c.z) > this.ext * .22, sol = d.dot(this.dir) < .99985;
    if (!(lejos && this.t > .5) && !(sol && this.t > 3)) return null;
    this.t = 0; this.n++; this.c.set(x, y, z); this.dir.copy(d); this.l.position.set(x + d.x * 1100, y + d.y * 1100, z + d.z * 1100); this.l.target.position.set(x, y, z); this.l.target.updateMatrixWorld(); this.l.updateMatrixWorld();
    this.lista(); for (const o of this.mov) o.castShadow = false; const s = this.sun.shadow, a = s.autoUpdate, g = this.r.shadowMap, n = g.needsUpdate, u = g.autoUpdate; s.autoUpdate = !s.map; this.l.shadow.needsUpdate = true; g.needsUpdate = true;
    return () => { for (const o of this.mov) o.castShadow = true; s.autoUpdate = a; g.needsUpdate = n || !u; };
  }
}
