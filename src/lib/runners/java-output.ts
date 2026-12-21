const JDK_PATH = /\/[^\s:'"()]*\/(?:jvm|jdk|jre|openjdk|java)[^\s:'"()]*/gi;

/**
 * Removes the run directory and JDK install paths from compiler and runtime output.
 * @param text - Raw `javac` or `java` output.
 * @param dir - The per-run temp directory.
 * @returns Output that is safe to show in the browser.
 */
export function cleanJavaOutput(text: string, dir: string): string {
  return text.split(dir).join("").replace(JDK_PATH, "<jdk>").trim();
}
