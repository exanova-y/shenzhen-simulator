// One diffuse bounce in the ink pass. Reuse the scene buffers so the cost is
// proportional to visible marble, even when the street is tiled around a torus.
export const planterLight = /* glsl */ `
  vec3 planterPoint(vec2 uv) {
    float z = texture2D(tDepth, uv).r;
    vec4 p = inverseProjection * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }

  vec3 lightMarble(vec3 stone, vec3 normal) {
    vec3 origin = planterPoint(vUv);
    float nearWeight = 1.0 - smoothstep(10.0, 25.0, -origin.z);
    if (nearWeight <= 0.0) return stone;

    // Project a 65 cm neighbourhood. A fixed spiral avoids boiling under
    // camera motion in this renderer, which has no temporal accumulation.
    vec2 radius = 0.325 / (max(-origin.z, 0.5) *
      vec2(inverseProjection[0][0], inverseProjection[1][1]));
    vec3 bounce = vec3(0.0);
    float blocked = 0.0;
    for (int i = 0; i < 12; ++i) {
      float angle = float(i) * 2.399963;
      vec2 uv = vUv + radius * vec2(cos(angle), sin(angle)) * ((float(i) + 0.5) / 12.0);
      if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) continue;
      vec3 delta = planterPoint(uv) - origin;
      float range = max(length(delta), 0.001);
      vec3 ray = delta / range;
      // Reject coplanar samples and distant silhouettes across a depth break.
      float weight = max(0.0, dot(normal, ray) - 0.05) * (1.0 - smoothstep(0.25, 0.9, range));
      blocked += weight;
      float facing = max(0.0, dot(normalAt(uv), -ray));
      bounce += texture2D(tColor, uv).rgb * weight * facing;
    }
    return stone * (1.0 + nearWeight * (1.8 * bounce - 0.65 * blocked) / 12.0);
  }
`
