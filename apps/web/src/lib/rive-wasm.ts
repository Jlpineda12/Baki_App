import { RuntimeLoader } from '@rive-app/canvas-lite';
import wasmUrl from '@rive-app/canvas-lite/rive.wasm?url';

/**
 * El runtime de Rive descarga su WASM desde un CDN por defecto. Lo servimos nosotros:
 * carga más rápido, funciona sin conexión (PWA) y no depende de terceros.
 */
RuntimeLoader.setWasmUrl(wasmUrl);
