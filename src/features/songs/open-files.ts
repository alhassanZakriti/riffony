/** Audio files opened in this visit, by song. The page only points at them; nothing is copied or kept. */
const urls = new Map<string, string>();

export const rememberFile = (songId: string, file: File) => urls.set(songId, URL.createObjectURL(file));

export const fileFor = (songId: string) => urls.get(songId) ?? null;
