# File Organizer Design

## Conclusion

Build a local web app that lets the user choose a folder, preview file organization results, and then move files into type-based subfolders after explicit confirmation.

## Scope

The first version is a safe MVP for Windows local use.

- The user manually selects any folder.
- The app scans only files directly inside that folder.
- The app does not recursively scan subfolders.
- The app groups files by extension into fixed category folders.
- The app shows a preview before moving anything.
- The app moves files only after the user clicks an execute action.
- The app never deletes files.
- The app never overwrites existing files.
- If a destination file already exists, the app appends a numeric suffix such as `report (1).pdf`.

## Categories

| Category | Folder | Extensions |
| --- | --- | --- |
| Images | `Images` | `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`, `.webp`, `.svg`, `.heic` |
| Videos | `Videos` | `.mp4`, `.mov`, `.avi`, `.mkv`, `.wmv`, `.flv`, `.webm` |
| Documents | `Documents` | `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.ppt`, `.pptx`, `.txt`, `.md`, `.csv` |
| Archives | `Archives` | `.zip`, `.rar`, `.7z`, `.tar`, `.gz` |
| Audio | `Audio` | `.mp3`, `.wav`, `.aac`, `.flac`, `.m4a`, `.ogg` |
| Installers | `Installers` | `.exe`, `.msi`, `.bat`, `.cmd`, `.ps1` |
| Others | `Others` | Any other file extension |

## User Flow

1. Start the local web server from `D:\Tool`.
2. Open the app in a browser at a local `localhost` URL.
3. Select or enter a target folder path.
4. Click scan.
5. Review the preview table with original file names and planned destination paths.
6. Click execute.
7. Review the result summary with moved, skipped, and failed counts.

## Architecture

Use a small Node.js app with a local HTTP server and static frontend.

- Backend:
  - Serves the web UI.
  - Provides a scan endpoint that validates the folder path and returns a move plan.
  - Provides an execute endpoint that validates the folder path again and moves files according to the plan.
  - Uses Node's filesystem APIs for directory reads, directory creation, and file moves.
- Frontend:
  - Shows the folder input, scan action, preview table, execute action, and result summary.
  - Does not perform direct filesystem access.
  - Sends requests to the local backend.

## Data Flow

Scan request:

1. Frontend sends the folder path to the backend.
2. Backend confirms the path exists and is a directory.
3. Backend reads only first-level entries.
4. Backend filters regular files.
5. Backend maps each file to a category folder.
6. Backend calculates a non-conflicting destination name.
7. Backend returns the preview plan.

Execute request:

1. Frontend sends the folder path and the previewed plan.
2. Backend revalidates the folder path.
3. Backend validates each planned source path stays inside the selected folder.
4. Backend creates destination folders if needed.
5. Backend moves files with collision-safe names.
6. Backend returns per-file results and summary counts.

## Error Handling

- Missing folder path: show a validation message.
- Folder does not exist: show a validation message.
- Path is not a directory: show a validation message.
- Permission denied: mark affected files as failed and show the filesystem error.
- File disappears between scan and execute: mark that file as skipped or failed.
- Destination collision: resolve with a numeric suffix.

## Safety Rules

- No recursive traversal in the MVP.
- No deletion.
- No overwrite.
- No hidden background execution.
- No automatic startup.
- Execute action is disabled until a successful scan returns at least one planned move.
- Moving category folders created by the app is avoided by scanning only regular files in the selected folder and ignoring existing category folders.

## Verification Plan

Create a temporary test directory with representative files, then verify:

- Scan returns the expected categories.
- Existing destination file names are not overwritten.
- Execute moves files into the correct category folders.
- Unknown extensions go to `Others`.
- Re-running scan after execute does not plan moves for already moved files.

Also run the app's available automated tests or smoke test script before reporting completion.

## Out Of Scope For MVP

- Recursive organization.
- Custom categories.
- Undo history.
- Drag-and-drop folder selection.
- Native desktop packaging.
- OCR or content-based classification.
