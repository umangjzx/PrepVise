export function SkeletonBlock({ height = 20, width = "100%", radius = 8, style }) {
  return (
    <div
      className="skeleton-block"
      style={{ height, width, borderRadius: radius, ...style }}
    />
  );
}

export function SkeletonPage() {
  return (
    <div className="page fade-in">
      <SkeletonBlock height={38} width="45%" style={{ marginBottom: 24 }} />
      <div className="stat-row">
        <SkeletonBlock height={100} width={160} radius={20} />
        <SkeletonBlock height={100} width={160} radius={20} />
      </div>
      <SkeletonBlock height={220} radius={20} style={{ marginTop: 24 }} />
    </div>
  );
}
