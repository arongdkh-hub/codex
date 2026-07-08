const CATEGORY_EXTENSIONS = {
  Images: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.heic'],
  Videos: ['.mp4', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.webm'],
  Documents: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md', '.csv'],
  Archives: ['.zip', '.rar', '.7z', '.tar', '.gz'],
  Audio: ['.mp3', '.wav', '.aac', '.flac', '.m4a', '.ogg'],
  Installers: ['.exe', '.msi', '.bat', '.cmd', '.ps1']
};

const EXTENSION_TO_CATEGORY = new Map(
  Object.entries(CATEGORY_EXTENSIONS).flatMap(([category, extensions]) =>
    extensions.map((extension) => [extension, category])
  )
);

export const CATEGORY_FOLDERS = [...Object.keys(CATEGORY_EXTENSIONS), 'Others'];

export function getCategoryForFile(fileName) {
  const extension = fileName.includes('.') ? `.${fileName.split('.').pop().toLowerCase()}` : '';
  return EXTENSION_TO_CATEGORY.get(extension) ?? 'Others';
}
