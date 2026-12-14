export function timeAgo(value: string, now = Date.now()) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    throw new Error("Inquiry has an invalid created_at timestamp.");
  }

  const elapsedSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (elapsedSeconds < 60) {
    return "Just now";
  }

  const units = [
    { seconds: 24 * 60 * 60, label: "day" },
    { seconds: 60 * 60, label: "hour" },
    { seconds: 60, label: "minute" },
  ];

  const unit = units.find(({ seconds }) => elapsedSeconds >= seconds);
  if (!unit) {
    return "Just now";
  }

  const amount = Math.floor(elapsedSeconds / unit.seconds);
  return `${amount} ${unit.label}${amount === 1 ? "" : "s"} ago`;
}
