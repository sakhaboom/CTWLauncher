import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/base.css";
import "./styles/theme.css";
import "./styles/cinematic-intro.css";
import "./styles/pixel-ui.css";
import "./styles/launcher-extra.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
