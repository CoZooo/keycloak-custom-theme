import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { StrictMode } from "react";
import KcPage from "./login/KcPage";

// The following block can be uncommented to test a specific page with `pnpm dev`
// Don't forget to comment back or your bundle size will increase

// import { getKcContextMock } from "./login/KcPageStory";

// if (import.meta.env.DEV) {
//   window.kcContext = getKcContextMock({
//     pageId: "login.ftl",
//     overrides: {}
//   });
// }

const root = createRoot(document.getElementById("root")!);

// Render synchronously so the first paint already has the page ready for
// cross-document view transitions.
flushSync(() => {
  root.render(
    <StrictMode>
      {!window.kcContext ? (
        <h1>No Keycloak Context</h1>
      ) : (
        <KcPage kcContext={window.kcContext} />
      )}
    </StrictMode>
  );
});
