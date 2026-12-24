// STYLE.BOLT: Iquique · luz.js 1.0 (beta 15.3) · SOL EN TODA LA CIUDAD Y AIRE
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

export class SolLejos {
  constructor(scene, sun, renderer, touch) {
    this.scene = scene; this.sun = sun; this.r = renderer; this.ext = touch ? 260 : 420; this.dir = new THREE.Vector3(); this.c = new THREE.Vector3(1e9, 0, 0); this.t = 9; this.on = true; this.n = 0; this.mov = [];
    const l = this.l = new THREE.DirectionalLight(0xffffff, 0), s = l.shadow; l.castShadow = true; s.mapSize.set(2048, 2048); s.autoUpdate = false; s.bias = -.0006; s.normalBias = touch ? .5 : .7;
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
