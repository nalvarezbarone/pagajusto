import { diagnosticar } from "./diagnostico";
(window as any).__pjDiag = diagnosticar(document, location.href);
