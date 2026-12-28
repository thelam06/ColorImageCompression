import { useRef, useState } from "react";

const WIDTH = 760;
const HEIGHT = 360;
const CENTER = [WIDTH / 2, HEIGHT / 2];
const SCALE = 126;

function color(rgb) {
  return `rgb(${rgb.map((value) => Math.round(value)).join(",")})`;
}

function project(rgb, yaw, pitch) {
  const [red, green, blue] = rgb.map((value) => (value - 127.5) / 127.5);
  const yawX = red * Math.cos(yaw) + blue * Math.sin(yaw);
  const yawZ = -red * Math.sin(yaw) + blue * Math.cos(yaw);
  const rotatedY = green * Math.cos(pitch) - yawZ * Math.sin(pitch);
  const depth = green * Math.sin(pitch) + yawZ * Math.cos(pitch);

  return {
    x: CENTER[0] + yawX * SCALE,
    y: CENTER[1] - rotatedY * SCALE,
    depth,
  };
}

const CUBE_VERTICES = Array.from({ length: 8 }, (_, index) => [
  index & 1 ? 255 : 0,
  index & 2 ? 255 : 0,
  index & 4 ? 255 : 0,
]);

export default function Rgb3DPlot({ chartData }) {
  const [yaw, setYaw] = useState(-0.65);
  const [pitch, setPitch] = useState(0.45);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef(null);
  const projectedPoints = chartData.sampled_points
    .map((rgb, index) => ({
      rgb,
      index,
      ...project(rgb, yaw, pitch),
    }))
    .sort((left, right) => left.depth - right.depth);
  const projectedCenters = chartData.centroids.map((rgb) => ({
    rgb,
    ...project(rgb, yaw, pitch),
  }));
  const projectedCube = CUBE_VERTICES.map((rgb) => project(rgb, yaw, pitch));

  const updateDrag = (event) => {
    if (!dragStart.current) return;
    const deltaX = event.clientX - dragStart.current.x;
    const deltaY = event.clientY - dragStart.current.y;
    dragStart.current = { x: event.clientX, y: event.clientY };
    setYaw((current) => current + deltaX * 0.01);
    setPitch((current) =>
      Math.max(-1.48, Math.min(1.48, current + deltaY * 0.01)),
    );
  };

  return (
    <div>
      <div className="d-flex flex-wrap gap-3 mb-2">
        <label className="small d-flex align-items-center gap-2">
          Góc ngang
          <input
            type="range"
            min="-180"
            max="180"
            value={Math.round((yaw * 180) / Math.PI)}
            aria-label="Góc xoay ngang"
            onChange={(event) => setYaw((Number(event.target.value) * Math.PI) / 180)}
          />
        </label>
        <label className="small d-flex align-items-center gap-2">
          Góc dọc
          <input
            type="range"
            min="-85"
            max="85"
            value={Math.round((pitch * 180) / Math.PI)}
            aria-label="Góc xoay dọc"
            onChange={(event) =>
              setPitch((Number(event.target.value) * Math.PI) / 180)
            }
          />
        </label>
      </div>
      <div className="w-100 overflow-auto">
        <svg
          className="w-100"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Biểu đồ 3D RGB có thể xoay"
          onPointerDown={(event) => {
            dragStart.current = { x: event.clientX, y: event.clientY };
            setIsDragging(true);
            event.currentTarget.setPointerCapture?.(event.pointerId);
          }}
          onPointerMove={updateDrag}
          onPointerUp={() => {
            dragStart.current = null;
            setIsDragging(false);
          }}
          onPointerCancel={() => {
            dragStart.current = null;
            setIsDragging(false);
          }}
          style={{ cursor: isDragging ? "grabbing" : "grab", touchAction: "none" }}
        >
          {CUBE_VERTICES.map((vertex, index) =>
            [1, 2, 4]
              .filter((bit) => !(index & bit))
              .map((bit) => {
                const next = index | bit;
                return (
                  <line
                    key={`edge-${index}-${next}`}
                    x1={projectedCube[index].x}
                    y1={projectedCube[index].y}
                    x2={projectedCube[next].x}
                    y2={projectedCube[next].y}
                    stroke="#cbd5e1"
                    strokeWidth="1"
                  />
                );
              }),
          )}
          {[
            { rgb: [255, 0, 0], label: "R" },
            { rgb: [0, 255, 0], label: "G" },
            { rgb: [0, 0, 255], label: "B" },
          ].map(({ rgb, label }) => {
            const origin = project([0, 0, 0], yaw, pitch);
            const endpoint = project(rgb, yaw, pitch);
            return (
              <g key={label}>
                <line
                  x1={origin.x}
                  y1={origin.y}
                  x2={endpoint.x}
                  y2={endpoint.y}
                  stroke={color(rgb)}
                  strokeWidth="2"
                />
                <text x={endpoint.x} y={endpoint.y} fill={color(rgb)} fontWeight="bold">
                  {label} 255
                </text>
              </g>
            );
          })}
          {projectedPoints.map((point) => (
            <circle
              key={`rgb-point-${point.index}`}
              cx={point.x}
              cy={point.y}
              r="2.8"
              fill={color(point.rgb)}
              fillOpacity="0.72"
            >
              <title>{`RGB ${point.rgb.join(", ")}`}</title>
            </circle>
          ))}
          {projectedCenters.map((center, index) => (
            <g key={`rgb-centroid-${index}`}>
              <circle
                cx={center.x}
                cy={center.y}
                r="10"
                fill="#fff"
                stroke="#111827"
                strokeWidth="4"
              />
              <circle
                cx={center.x}
                cy={center.y}
                r="6"
                fill={color(center.rgb)}
                stroke="#fff"
                strokeWidth="2"
              />
              <title>{`Tâm ${index + 1}: RGB ${center.rgb.map(Math.round).join(", ")}`}</title>
            </g>
          ))}
        </svg>
      </div>
      <p className="small text-secondary mb-0">
        Kéo biểu đồ để xoay hoặc dùng thanh góc. Các trục RGB có miền 0–255.
      </p>
    </div>
  );
}
