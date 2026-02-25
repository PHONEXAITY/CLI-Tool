import {
  readFile as fsReadFile,
  writeFile as fsWriteFile,
  access,
  readdir,
  mkdir,
  copyFile as fsCopyFile,
} from 'node:fs/promises';

/**
 * Reads a file as UTF-8 text.
 * @param filePath - Absolute or relative path to the file
 * @returns The file contents as a string
 * @throws Error with message including filePath and cause when read fails
 */
export async function readFile(filePath: string): Promise<string> {
  try {
    return await fsReadFile(filePath, 'utf-8');
  } catch (error) {
    throw new Error(
      `Failed to read file "${filePath}": ${(error as Error).message}`
    );
  }
}

/**
 * Writes string content to a file (UTF-8).
 * Does not create parent directories; use ensureDir if needed.
 * @param filePath - Absolute or relative path to the file
 * @param content - String content to write
 * @returns Promise that resolves when write completes
 * @throws Error with message including filePath and cause when write fails
 */
export async function writeFile(
  filePath: string,
  content: string
): Promise<void> {
  try {
    await fsWriteFile(filePath, content, 'utf-8');
  } catch (error) {
    throw new Error(
      `Failed to write file "${filePath}": ${(error as Error).message}`
    );
  }
}

/**
 * Checks whether a path exists and is accessible.
 * @param filePath - Absolute or relative path to check
 * @returns true if the path exists and is accessible, false otherwise (never throws)
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lists entry names in a directory.
 * @param dirPath - Absolute or relative path to the directory
 * @returns Array of entry names (strings), not full paths
 * @throws Error with message including dirPath and cause when listing fails
 */
export async function listDir(dirPath: string): Promise<string[]> {
  try {
    return await readdir(dirPath);
  } catch (error) {
    throw new Error(
      `Failed to list directory "${dirPath}": ${(error as Error).message}`
    );
  }
}

/**
 * Creates a directory and any missing parents recursively. Idempotent.
 * @param dirPath - Absolute or relative path to the directory
 * @returns Promise that resolves when the directory exists
 * @throws Error with message including dirPath and cause when creation fails
 */
export async function ensureDir(dirPath: string): Promise<void> {
  try {
    await mkdir(dirPath, { recursive: true });
  } catch (error) {
    throw new Error(
      `Failed to create directory "${dirPath}": ${(error as Error).message}`
    );
  }
}

/**
 * Copies a file from source to destination. Overwrites destination if it exists.
 * @param src - Source file path
 * @param dest - Destination file path
 * @returns Promise that resolves when copy completes
 * @throws Error with message including both paths and cause when copy fails
 */
export async function copyFile(src: string, dest: string): Promise<void> {
  try {
    await fsCopyFile(src, dest);
  } catch (error) {
    throw new Error(
      `Failed to copy file from "${src}" to "${dest}": ${(error as Error).message}`
    );
  }
}
