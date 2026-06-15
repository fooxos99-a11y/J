export function formatNumber(value: number) {
  return new Intl.NumberFormat("ar-SA").format(value);
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
  }).format(new Date(value));
}
