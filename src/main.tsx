import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";

// The fonts come from this site, never from Google: no visitor's address
// reaches fonts.googleapis.com or fonts.gstatic.com.
import "@fontsource/fredoka/400.css";
import "@fontsource/fredoka/500.css";
import "@fontsource/fredoka/600.css";
import "@fontsource/nunito-sans/400.css";
import "@fontsource/nunito-sans/700.css";
import "@fontsource/nunito-sans/900.css";
// The Court of Draconia's own: declared here, fetched only where they are drawn.
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/500.css";
import "./styles.css";
import "./realms/court-of-draconia/draconia.css";

const root = document.querySelector("#root");

if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
