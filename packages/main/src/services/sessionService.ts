export interface AuthSession {
  token: string;
  username: string;
}



let session: AuthSession | null = null;

const PLAYER_NAME = /^[A-Za-z0-9_]{3,16}$/;

export function setSession(next: AuthSession | null): void {
  if (!next) {
    session = null;
    return;
  }

  const username = next.username.trim();
  if (!next.token || !PLAYER_NAME.test(username)) {
    session = null;
    return;
  }

  session = { token: next.token, username };
}

export function getSession(): AuthSession | null {
  return session;
}

export function hasSession(): boolean {
  return session !== null;
}



export function requirePlayerName(): string {
  if (!session) {
    throw new Error("Нет авторизации на сайте CTW. Войди в лаунчер.");
  }
  return session.username;
}
