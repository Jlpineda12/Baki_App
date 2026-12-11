# Auditoría UX/UI de LingoPulse y propuesta de organización

Fecha: 10 de diciembre de 2026. Revisé la app (Expo, `apps/mobile`) corriendo en el navegador con un jugador A2 de prueba, su sistema de diseño (`apps/mobile/src/theme/colors.ts`, `components/ui.tsx`, `components/AppChrome.tsx`) y la versión web nueva (`apps/web`).

---

## 1. Qué pasó con el diseño anterior

La app ya tenía un sistema de diseño propio, **"Apple Arcade + islas 3D"**:

| Pieza | App (diseño anterior) | Web nueva (`apps/web`) |
|---|---|---|
| Fondo | Azul hielo `#F3F6FC`, tarjetas blancas | Arena cálida `#FFE9C9`, papel `#FFFDF8` |
| Color principal | Azul iOS `#007AFF` + cielo `#47C2FF` | Amarillo sol `#FFC23D` + verde |
| Tipografía | Fuente del sistema (SF Pro), pesos 700–800 | Fredoka + Nunito (Google Fonts) |
| Íconos | Ionicons + MaterialCommunityIcons + `Glyph` | Set SVG propio de dos tonos |
| Sombras | Suaves y difusas (estilo iOS) | "Labio" 3D sólido tipo juguete |
| Bordes | Radios grandes (26 / 22 / 16) | 28 / 18 / 12 |
| Mascota | Compañero **3D configurable** (especie, colores, pelo, ropa) en una isla flotante | Pip 2D fijo animado con Rive |
| Color por habilidad | Hablar coral · Escuchar violeta · Leer verde · **Escribir ámbar** · **Diario azul** | Hablar coral · Escuchar violeta · Leer verde · **Escribir azul** · **Diario amarillo** |

**En corto:** al crear la web armé una identidad nueva (cálida, de juguete) en vez de reutilizar la de la app. Por eso los colores no coinciden. Además, el mismo color significa cosas distintas en cada plataforma (en la app el azul es "Diario"; en la web el azul es "Escribir"), y eso confunde a quien use las dos.

**Recomendación:** volver a **una sola identidad**, partiendo de la de la app (el mundo de cielo azul con islas y la mascota 3D ya es la "marca" que ustedes conocen). De la web conviene quedarse solo con lo que mejora la app: botones con presión 3D, fuente redondeada para títulos y animaciones Rive para momentos puntuales.

---

## 2. Lo que la app hace bien (mantener)

1. **Inicio enfocado en una sola acción:** la tarjeta "Sesión de hoy · 5 min" con 3 pasos y un botón grande. Es justo lo que recomienda la investigación: Duolingo pasó a un camino lineal porque los usuarios no sabían si lo estaban usando "bien" ([blog de Duolingo](https://blog.duolingo.com/new-duolingo-home-screen-design), [NBC](https://www.nbcnews.com/tech/tech-news/duolingos-update-redesign-luis-von-ahn-interview-rcna44655)).
2. **Mapa de islas con faros y puentes:** tiene personalidad y muestra el progreso de forma visual.
3. **Escudos de racha:** perdonar días perdidos coincide con la evidencia (ver sección 4).
4. **Barra de pestañas flotante con 4 opciones**, indicador animado y color por sección.
5. **Mascota que reacciona** (feliz, triste, sueño) y crece por etapas (Huevo → Adulto). Le da a la app un "para qué" emocional.

---

## 3. Problemas encontrados (por prioridad)

### Alta

**A1. Dos identidades visuales (app y web).** Ver sección 1. Hay que unificar tokens de color, tipografía, íconos y mascota.

**A2. Contraste insuficiente (WCAG AA pide 4.5:1 para texto normal).** Medido con la fórmula oficial:

| Uso | Colores | Contraste | Arreglo sugerido (mismo tono) |
|---|---|---|---|
| Etiquetas de pestañas inactivas, captions (`ink3`) | `#94A0B8` sobre blanco | **2.63** | `#617192` → 4.53 |
| Texto gris sobre el fondo (`inkMuted`) | `#7E89A6` sobre `#F3F6FC` | **3.22** | `#637090` → 4.56 |
| Texto blanco sobre azul | blanco / `#007AFF` | **4.02** | `#0071ED` → 4.58 |
| Texto blanco sobre verde | blanco / `#22B567` | **2.67** | `#19864C` → 4.61 |
| Texto blanco sobre coral | blanco / `#FF4769` | **3.30** | `#ED002C` → 4.53 |
| Texto blanco sobre ámbar | blanco / `#FF9F0A` | **2.06** | Usar texto oscuro sobre ámbar |
| Texto blanco sobre dorado | blanco / `#D99B26` | **2.42** | Usar texto oscuro sobre dorado |

Los degradados de botones e íconos pueden mantener su brillo; lo que hay que oscurecer es el color **detrás de texto**.

**A3. La mascota por defecto se parece demasiado a un personaje famoso.** El compañero 3D por defecto (rosado, redondo, pies rojos, brazos cortos) es casi idéntico a Kirby, de Nintendo. Aunque el proyecto es personal, conviene darle una silueta propia: el brote de Pip, orejas, cola o una forma distinta. Así la mascota es reconocible como **de LingoPulse** y se evita un problema de propiedad intelectual si algún día se publica.

**A4. El inicio bloquea casi todo detrás de "Hablar".** El aviso dice: *"Habla con [mascota] para desbloquear hoy la ruta de islas, el evento, la liga y los minijuegos"*. Hablar es la actividad más difícil y la que más vergüenza da a un principiante. Bloquear todo detrás de ella va contra la **autonomía**, que es lo que mejor explica cuándo funciona la gamificación en el aprendizaje ([meta-análisis 2023, Springer](https://link.springer.com/article/10.1007/s11423-023-10337-7); [Sailer y Homner 2019](https://link.springer.com/article/10.1007/s10648-019-09498-w)).
→ Desbloquear con **cualquier** actividad del día, y premiar más a quien hable (bonus), en vez de castigar a quien no habla.

### Media

**M1. La barra superior está saturada.** Tiene logo, racha, monedas, música, acento (UK/US) y ajustes: seis elementos en 375 px. Música y acento son ajustes que se cambian una vez; deberían vivir en Ajustes. La barra queda con **racha + monedas + perfil**.

**M2. Nombres que se pisan:**
- La pestaña se llama **"Ruta"**, pero dentro de **"Islas"** hay un segmento **"Mi ruta"**. Hay dos "rutas" distintas.
- El paso 1 del inicio ("Palabra del día") y la pestaña **"Cofre Diario"** llevan al mismo contenido, pero la pantalla se titula **"Daily Drop"**.
- Propuesta: un solo nombre por concepto (ver sección 5).

**M3. Demasiadas monedas y sistemas a la vez.** XP, monedas, **estrellas** (otra moneda), racha, escudos, liga, eventos, etapas de la mascota, casa, ropa y minijuegos: todo visible desde el primer día. Es lo contrario de la **revelación progresiva** ("progressive disclosure"), que mejora el aprendizaje, la eficiencia y los errores de usuarios nuevos ([NN/g](https://www.nngroup.com/articles/progressive-disclosure/)).
→ Mostrar los sistemas de a poco (sección 5.3) y fusionar estrellas con monedas si no hay una razón fuerte para dos monedas.

**M4. Idioma inconsistente para A1–A2.** Con nivel A2, el inicio saluda "Good evening" y el cofre se titula "Daily Drop". Si es intencional (exposición al inglés), conviene que sea una regla explícita: por ejemplo, el saludo en inglés **con la traducción debajo**. Si no, debe ir en español como el resto.

### Baja

**B1. Nombre de mascota vacío.** `DEFAULT_PET.name` es `''`. Si un perfil queda sin nombre (por ejemplo, al migrar datos antiguos), aparecen frases cortadas: "Habla con  para desbloquear…", "Practica con", y la pestaña de la mascota queda sin etiqueta. → Usar "Pip" como respaldo.

**B2. Racha en 0 con escudos disponibles.** Visualmente, "0" con una llama gris no le dice al usuario que *puede salvarla*. → Mostrar "en riesgo" con un color y un mensaje cuando `atRisk` es verdadero (la web ya lo hace).

---

## 4. Lo que dice la investigación (resumen aplicado)

| Hallazgo | Fuente | Qué significa para LingoPulse |
|---|---|---|
| La gamificación tiene efectos **pequeños pero reales** en aprendizaje (g ≈ 0.49 cognitivo, 0.36 motivación), y es más estable en lo cognitivo | [Sailer y Homner 2019](https://link.springer.com/article/10.1007/s10648-019-09498-w) | Los juegos deben **servir** al aprendizaje (practicar), no ser decoración. |
| Funciona cuando satisface **autonomía, competencia y relación**; los obstáculos típicos son sentirse poco competente y sin opciones | [Meta-análisis 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7) | Dejar elegir actividad, dar feedback claro de logro y aprovechar que son dos hermanos (relación). |
| La racha usa aversión a la pérdida; dar **margen** motiva más que reglas rígidas; metas diarias bajas mantienen más rachas | [Duolingo: cómo la racha forma hábito](https://blog.duolingo.com/how-duolingo-streak-builds-habit), [Duolingo: mejorando la racha](https://blog.duolingo.com/improving-the-streak) | Mantener la meta en ~5 min y los escudos. No subir la exigencia diaria. |
| Perder **un** día casi no afecta la formación del hábito (estudio de Lally); las rachas punitivas hacen que la gente abandone | [Mobbin: 859 diseños de rachas](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs), [The Decision Lab](https://thedecisionlab.com/fr-CA/insights/consumer-insights/streak-creep-the-perils-of-too-much-gamification) | Al romper la racha: mensaje amable y opción de "reparar", nunca culpa. |
| Los buenos sistemas de racha incluyen congeladores, reglas flexibles o períodos de gracia | [Smashing Magazine 2026](https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/) | Ya existe con los escudos; falta explicarlo mejor en la interfaz. |
| Las insignias sirven cuando reflejan un logro **real** | [UX Mag](https://uxmag.com/articles/gamification-2-0-beyond-points-and-badges-designing-for-players-not-metrics-chapter-1-the-problem), [Appcues](https://appcues.com/blog/getting-gamification-right) | Premiar hitos de inglés ("primera conversación de 2 min") más que clics. |
| Barra de pestañas: **máximo ~5 opciones**, siempre visible | [NN/g: patrones de navegación móvil](https://www.nngroup.com/articles/mobile-navigation-patterns/) | Mantener 4 pestañas. |
| Ocultar la navegación empeora la experiencia, **más en escritorio** que en móvil | [NN/g: mobile first, not mobile only](https://www.nngroup.com/articles/mobile-first-not-mobile-only/) | En computador, riel lateral siempre visible (sin menú hamburguesa). |
| Patrón por tamaño: barra inferior en teléfono → riel en tablet → barra lateral en escritorio | [UXPin](https://www.uxpin.com/studio/blog/mobile-navigation-examples/) | Es el patrón que ya usa la web; hay que aplicarlo también a la app en web. |
| Revelación progresiva: mostrar primero lo esencial; lo que aparece de entrada "se lee" como importante | [NN/g](https://www.nngroup.com/articles/progressive-disclosure/) | Calendario de desbloqueo de funciones (5.3). |

*Nota:* varias cifras que circulan (por ejemplo, "una racha de 7 días hace 3.6 veces más probable terminar el curso") no tienen una fuente primaria verificable, así que no las uso como base.

---

## 5. Propuesta de organización

### 5.1 Arquitectura: 4 secciones con un nombre cada una

| Pestaña | Qué contiene | Reemplaza a |
|---|---|---|
| **Hoy** | Sesión de hoy (5 min: cofre → práctica → hablar) y, debajo, lo del día: evento y minijuego desbloqueado | "Ruta" + "Cofre Diario" |
| **Islas** | El mapa de unidades por nivel (camino lineal) y "Práctica libre" por habilidad | "Islas" (sin el segmento "Mi ruta") |
| **[Nombre de la mascota]** | Mascota, casa, ropa y comida | Pestaña de la mascota |
| **Yo** | Racha y escudos, liga, palabras guardadas, estadísticas, ajustes (música, acento, nivel) y cambio de jugador | Botones de la barra superior + ajustes |

- El **Cofre** deja de ser una pestaña y pasa a ser el paso 1 de "Hoy". Hoy hay dos caminos al mismo contenido.
- Barra superior solo con **racha · monedas** (y el avatar, que lleva a "Yo").

### 5.2 Estructura del día (el "bucle" principal)

1. **Abrir:** Hoy muestra un solo botón, "Continuar (paso 2 de 3)".
2. **Practicar:** 3 pasos cortos. El orden se adapta: el que hablar le cuesta, puede empezar por escuchar.
3. **Recompensa:** monedas y XP, más una reacción de la mascota.
4. **Gastar:** la mascota y su casa (la razón para volver mañana).
5. **Volver:** recordatorio amable y racha con escudos.

### 5.3 Revelación progresiva (qué aparece y cuándo)

| Momento | Se muestra |
|---|---|
| Día 1 | Hoy (sesión), mascota, monedas, racha |
| Día 2–3 | Islas (mapa de unidades) |
| Día 3 | Minijuegos |
| Día 5 | Casa y ropa de la mascota |
| Día 7 (primer hito de racha) | Liga semanal y eventos |
| Cuando se gane el primero | Escudos, explicados en ese momento |

Cada vez que algo se desbloquea: una tarjeta corta de una línea ("¡Nuevo! Minijuegos: practica vocabulario en 1 minuto") en vez del tutorial largo al inicio.

### 5.4 Pantalla grande (computador y tablet)

- **Teléfono:** barra inferior de 4 pestañas (como ahora).
- **Tablet:** riel lateral con íconos y etiqueta.
- **Computador:** riel lateral, contenido al centro (máx. ~720 px de ancho de lectura) y **panel derecho** con la mascota, metas del día y racha. Hoy la app en web solo estira la vista del teléfono.

### 5.5 Sistema de diseño unificado

Un solo archivo de tokens compartido (por ejemplo `packages/shared/src/design/tokens.ts`) que usen **la app y la web**:

- **Base:** paleta de la app (cielo azul, tarjetas blancas) con los colores de texto corregidos de la tabla A2.
- **Color por habilidad (único):** Hablar coral · Escuchar violeta · Leer verde · Escribir ámbar · Hoy/Cofre azul · Mascota rosado.
- **Tipografía:**
  - SF solo existe en Apple. Para que se vea igual en Windows y Android, usar una fuente redondeada abierta para títulos (por ejemplo Nunito o Fredoka) y la del sistema para texto largo.
- **Mascota:**
  - La misma en todas partes. La carpeta `pet3d` es three.js puro, así que la web puede mostrar **el mismo compañero 3D** que el usuario eligió en la app.
  - Rive queda para animaciones 2D chicas: confeti, cofre que se abre, llama de racha.
- **Botones:**
  - Mantener la presión 3D de la web (sensación de juego), pero con los colores de la app.

---

### 5.6 Identidad de las tarjetas: "bitácora de viaje"

Lo que hacía que las tarjetas se sintieran "hechas por IA" era repetir los mismos recursos en todas: sombra difusa + degradado o tinte + etiqueta EN MAYÚSCULAS espaciada + insignias. Las apps de referencia (colecciones de Mobbin) usan superficies planas, un solo color fuerte, ilustraciones con personalidad y dejan que la tipografía haga el trabajo.

Regla de LingoPulse: **cada tarjeta es un objeto físico del viaje entre islas.**

| Objeto | Dónde | Cómo se ve |
|---|---|---|
| Juguete (base) | `Card` y casi todo | Blanco plano, borde sólido de 1.5 px y "labio" inferior de 4 px del mismo tono (igual que `.toy` en la web). Sin sombra difusa. |
| Pasaje | Sesión de Hoy | Cabecera con la mascota, línea perforada con muescas y los pasos como lista; el botón es el "abordar". |
| Calcomanía | "Más para hoy" | Tarjeta blanca con el ícono sobre un cuadrito de color ligeramente girado, como pegado a mano. |

Además: las etiquetas pequeñas van en tipo oración (no MAYÚSCULAS espaciadas), un color de acento por tarjeta y nada de degradados en las tarjetas de contenido (los degradados quedan para ilustraciones y botones de juego).

### 5.7 Ideas de las referencias para toda la app

Patrones vistos en las colecciones públicas de Mobbin (apps de hábitos, juegos y social) y cómo llevarlos a LingoPulse sin copiar ninguna app:

1. **Un objeto grande + una frase + un botón** en los momentos clave (racha en riesgo, fin de sesión, nivel nuevo): en vez de tarjetas con muchos datos, una ilustración de Mochi o de la isla, una frase corta y una sola acción. Debajo, un calendario simple de la semana para la racha.
2. **Vocabulario como colección**: "Mi vocabulario" como cartas coleccionables (calcomanías giradas, con la isla donde se ganó cada palabra), no como lista.
3. **Resumen del día tipo diario**: al terminar la sesión, "Completaste 3 pasos" con las calcomanías ganadas y un selector Hoy / Esta semana.
4. **Bienvenida con collage**: el registro y las pantallas vacías con calcomanías, flechas dibujadas a mano y fotos de las islas, en vez de texto explicativo.
5. **Elegir con chips**: intereses y temas (viajes, trabajo, series…) como fichas tocables con ícono, para personalizar las islas.
6. **Una sola acción fuerte por pantalla**: el botón azul con labio es "la" acción; lo demás va como enlace o ficha secundaria.

Referencias: mobbin.com (colecciones públicas), pageflows.com y theappfuel.com (esta última se centra en anuncios, útil para la tienda de apps, no para las pantallas).

## 6. Plan sugerido (en orden)

1. **Tokens compartidos y contraste**: crear los tokens y aplicarlos en la app y la web (soluciona A1 y A2).
2. **Mascota propia**: rediseñar la silueta por defecto (A3) y usarla también en la web.
3. **Reorganizar navegación**: Hoy · Islas · Mascota · Yo; limpiar la barra superior (A4, M1 y M2).
4. **Revelación progresiva** y fusión de monedas (M3).
5. **Detalles**: idioma por nivel (M4), nombre por defecto (B1), racha en riesgo (B2).
6. **Prueba con ustedes dos**: 5 tareas cronometradas en el celular y el computador, por ejemplo "termina la sesión de hoy" o "cambia el acento". Se anota dónde dudan.
