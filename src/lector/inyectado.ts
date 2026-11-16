// Este archivo se inyecta en la pestaña SOLO cuando la persona aprieta el botón (permiso activeTab).
import { leerPagina } from "./lector";
(window as any).__pjLectura = leerPagina(document, location.href);
