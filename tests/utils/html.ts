/** Collect the src/href values of <script> and <link rel="stylesheet"> tags. */
export function extractAssetPaths(html: string): string[] {
  const paths: string[] = [];
  const patterns = [/<script[^>]+src="([^"]+)"/g, /<link[^>]+href="([^"]+\.css[^"]*)"/g];

  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(html)) !== null) {
      paths.push(match[1]);
    }
  }

  // only same-origin, absolute paths can be requested through the test client
  return Array.from(new Set(paths.filter(p => p.startsWith('/'))));
}
