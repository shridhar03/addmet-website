/** Counts up to the figure when it scrolls into view. The HTML always holds the real figure. */
export function CountUp({ to, suffix = "", prefix = "" }: { to: number; suffix?: string; prefix?: string }) {
  return <span>{prefix}<span data-count="">{to}</span>{suffix}</span>;
}
