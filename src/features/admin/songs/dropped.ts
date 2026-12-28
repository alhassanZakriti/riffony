const AUDIO = /\.(?:mp3|m4a|aac|wav|flac|ogg|opus)$/i;

export const audioOnly = (files: Iterable<File>) =>
  [...files]
    .filter((f) => !f.name.startsWith(".") && (AUDIO.test(f.name) || f.type.startsWith("audio/")))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

/** A folder hands over its files a hundred at a time. */
async function filesIn(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) return [await new Promise<File>((ok, fail) => (entry as FileSystemFileEntry).file(ok, fail))];
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const files: File[] = [];
  for (;;) {
    const entries = await new Promise<FileSystemEntry[]>((ok, fail) => reader.readEntries(ok, fail));
    if (!entries.length) return files;
    for (const inside of entries) files.push(...(await filesIn(inside)));
  }
}

/** Every audio file in what was dropped, folders included. */
export async function droppedFiles(data: DataTransfer): Promise<File[]> {
  // Has to be read before anything is awaited, because the browser empties it after the drop.
  const entries = [...data.items].map((i) => i.webkitGetAsEntry()).filter((e) => e !== null);
  if (!entries.length) return audioOnly(data.files);
  const files = await Promise.all(entries.map((e) => filesIn(e).catch(() => [])));
  return audioOnly(files.flat());
}
