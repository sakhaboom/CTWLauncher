let quitting = false;

/** true, когда приложение завершается по-настоящему (меню трея, app.quit). */
export function isQuitting(): boolean {
  return quitting;
}

export function setQuitting(value: boolean): void {
  quitting = value;
}
