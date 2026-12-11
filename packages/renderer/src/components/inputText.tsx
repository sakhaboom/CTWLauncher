import { useEffect, useState, type Ref } from "react";
import { LockSimple } from "@phosphor-icons/react";

interface InputTextProps {
  value: string;
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * Ник игрока. Редактировать нельзя: он берётся из аккаунта CTW при входе,
 * а main-процесс всё равно подставит ник из сессии сайта.
 */
export default function InputText({ value, inputRef }: InputTextProps) {
  const [nickname, setNickname] = useState(value);

  useEffect(() => {
    const read = () => setNickname(localStorage.getItem("ctw_username") ?? value);

    read();
    window.addEventListener("authChanged", read);
    window.addEventListener("storage", read);

    return () => {
      window.removeEventListener("authChanged", read);
      window.removeEventListener("storage", read);
    };
  }, [value]);

  return (
    <label className="launcher-nickname" title="Ник из аккаунта CTW">
      <span className="launcher-nickname-label">Ник</span>
      <input
        id="launcher-nickname"
        className="launcher-nickname-field"
        ref={inputRef}
        value={nickname}
        readOnly
        autoComplete="off"
        spellCheck={false}
        aria-readonly="true"
        onChange={() => undefined}
      />
      <span className="launcher-nickname-lock" aria-hidden="true">
        <LockSimple size={12} />
      </span>
    </label>
  );
}
