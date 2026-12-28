function clipToCloserHalfPlane(polygon, center, other) {
  const normalX = other[0] - center[0];
  const normalY = other[1] - center[1];
  const limit =
    (other[0] ** 2 + other[1] ** 2 - center[0] ** 2 - center[1] ** 2) / 2;

  if (normalX === 0 && normalY === 0) return polygon;

  const clipped = [];
  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index];
    const next = polygon[(index + 1) % polygon.length];
    const currentDistance = current[0] * normalX + current[1] * normalY - limit;
    const nextDistance = next[0] * normalX + next[1] * normalY - limit;
    const currentInside = currentDistance <= 0;
    const nextInside = nextDistance <= 0;

    if (currentInside) clipped.push(current);
    if (currentInside !== nextInside) {
      const ratio = currentDistance / (currentDistance - nextDistance);
      clipped.push([
        current[0] + ratio * (next[0] - current[0]),
        current[1] + ratio * (next[1] - current[1]),
      ]);
    }
  }
  return clipped;
}

function createCells(centers, bounds) {
  const rectangle = [
    [bounds.left, bounds.top],
    [bounds.right, bounds.top],
    [bounds.right, bounds.bottom],
    [bounds.left, bounds.bottom],
  ];

  return centers.map((center, index) => {
    let polygon = rectangle;
    centers.forEach((other, otherIndex) => {
      if (otherIndex !== index && polygon.length > 0) {
        polygon = clipToCloserHalfPlane(polygon, center, other);
      }
    });
    return polygon;
  });
}

export default function VoronoiPlot({ chartData, centers }) {
  const bounds = { left: 42, right: 718, top: 42, bottom: 278 };
  const cells = createCells(centers, bounds);
  const isHighK = chartData.centroids.length > 16;
  const opacity = isHighK ? 0.12 : 0.28;

  return (
    <>
      {cells.map((polygon, index) =>
        polygon.length > 0 ? (
          <path
            key={`cell-${index}`}
            d={`${polygon.map(([x, y], pointIndex) => `${pointIndex ? "L" : "M"}${x},${y}`).join(" ")} Z`}
            fill={`rgb(${chartData.centroids[index].map(Math.round).join(",")})`}
            fillOpacity={opacity}
            stroke={`rgb(${chartData.centroids[index].map(Math.round).join(",")})`}
            strokeOpacity={isHighK ? 0.35 : 0.7}
            strokeWidth="1"
          >
            <title>{`Vùng tâm cụm ${index + 1}`}</title>
          </path>
        ) : null,
      )}
    </>
  );
}
