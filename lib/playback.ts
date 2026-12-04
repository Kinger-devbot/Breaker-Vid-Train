export function watchedThrough(ranges: [number, number][]) {
 let end = 0;
 for (const [from, to] of [...ranges].sort((a,b) => a[0]-b[0])) { if(from > end + 0.25) break; end=Math.max(end,to); }
 return end;
}
export function seekPosition(requested: number, frontier: number) { return Math.max(0,Math.min(requested,frontier)); }
