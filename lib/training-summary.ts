export function watchStatus(progress: number[], count: number) {
  if (progress.length === count && progress.every(p => p === 100)) return "Watched";
  return progress.some(p => p > 0) ? "In progress" : "Not started";
}
export function csvCell(value: string | number) {
  const text = String(value).replace(/^[\s]*[=+@-]/, match => "'" + match);
  return '"' + text.replace(/"/g, '""') + '"';
}
