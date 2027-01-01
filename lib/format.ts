export function formatAmount(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

export function formatDate(date: Date) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formatted = formatter.format(date);
  return formatted;
}

// Display only: param names are also the keys in saved workflows, edges and
// executors, so fix their casing here instead of renaming them
export function formatParamName(name: string) {
  return name.replace(/\bUrl\b/g, "URL").replace(/\bHtml\b/g, "HTML");
}
