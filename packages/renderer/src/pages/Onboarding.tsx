import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  GameController,
  ShieldCheck,
  RocketLaunch,
} from "@phosphor-icons/react";

const STORAGE_KEY = "ctw_onboarding_done";

const STEPS = [
  {
    icon: <GameController size={26} weight="duotone" aria-hidden="true" />,
    title: "Это лаунчер сервера CTW",
    text: "Одна кнопка — и ты в игре. Лаунчер сам скачает нужную версию Minecraft, Forge и сборку модов, а потом запустит клиент.",
    note: "Ничего настраивать вручную не нужно.",
  },
  {
    icon: <ShieldCheck size={26} weight="duotone" aria-hidden="true" />,
    title: "Вход только через аккаунт сайта",
    text: "Ты уже вошёл под своим аккаунтом Create The World. Ник привязан к нему — зайти под чужим именем нельзя.",
    note: "Сессия живёт 12 часов, потом лаунчер попросит войти снова.",
  },
  {
    icon: <RocketLaunch size={26} weight="duotone" aria-hidden="true" />,
    title: "Готово — жми «Запустить игру»",
    text: "Сборка и моды обновляются автоматически перед каждым запуском. Если сервер недоступен, лаунчер покажет это на главном экране.",
    note: "Настройки памяти и окна — на вкладке «Настройки».",
  },
];

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const current = STEPS[step];

  const finish = () => {
    localStorage.setItem(STORAGE_KEY, "1");
    onDone();
  };

  return (
    <div className="onboarding">
      <div className="onboarding__stage" aria-hidden="true">
        <img src="./bg2.jpg" alt="" />
        <div className="onboarding__scrim" />
      </div>

      <div className="onboarding__panel">
        <div className="onboarding__head">
          <img className="onboarding__logo" src="./logo.png" alt="" aria-hidden="true" />
          <div>
            <span className="onboarding__kicker">CTW Launcher</span>
            <h1 className="onboarding__title">Первый запуск</h1>
          </div>
        </div>

        <div className="onboarding__icon">{current.icon}</div>
        <h2 className="onboarding__step-title">{current.title}</h2>
        <p className="onboarding__text">{current.text}</p>
        <p className="onboarding__note">{current.note}</p>

        <div className="onboarding__dots" role="tablist" aria-label="Шаги">
          {STEPS.map((_, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={index === step}
              aria-label={`Шаг ${index + 1}`}
              className={`onboarding__dot${index === step ? " onboarding__dot--active" : ""}`}
              onClick={() => setStep(index)}
            />
          ))}
        </div>

        <div className="onboarding__actions">
          {step > 0 ? (
            <button
              type="button"
              className="onboarding__back"
              onClick={() => setStep(step - 1)}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Назад
            </button>
          ) : (
            <button type="button" className="onboarding__skip" onClick={finish}>
              Пропустить
            </button>
          )}

          <button
            type="button"
            className="onboarding__next"
            onClick={() => (last ? finish() : setStep(step + 1))}
          >
            {last ? "Поехали" : "Дальше"}
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
