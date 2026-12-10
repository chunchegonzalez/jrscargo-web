import fs from 'fs';
import path from 'path';

let cachedLogoDataUri: string | null = null;

export function getJrsLogoDataUri(): string {
  if (cachedLogoDataUri) return cachedLogoDataUri;
  try {
    const filePath = path.join(process.cwd(), 'public', 'logo.png');
    const buf = fs.readFileSync(filePath);
    cachedLogoDataUri = `data:image/png;base64,${buf.toString('base64')}`;
    return cachedLogoDataUri;
  } catch {
    return 'https://www.jrscargocr.com/logo.png';
  }
}
