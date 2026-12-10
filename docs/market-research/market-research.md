# Estudio de mercado: app React Native (fase 0)

Datos recogidos el **10 de diciembre de 2026**.

**Fuentes:**
- **App Store:** búsqueda por país en ES, US, GB, DE, FR y MX, con `app-store-scraper`. Da la nota y el número de valoraciones.
- **Google Play:** búsqueda por idioma (es, en, de, fr), con `google-play-scraper`. Las instalaciones son globales.
- **Quejas de usuarios:** skill `app-pain`, con 100 reseñas por app en Google Play US.
  - Las agrupaciones de Splitwise y AppBlock las hizo el servidor de la skill.
  - Las de Tricount, Opal y el marcador de pádel las agrupé yo a mano, porque se agotó el cupo gratis de análisis.

Datos en bruto en `data/` y script en `market.mjs`.

**Requisitos de cada candidata:**
- Necesita un módulo nativo propio.
- Puede venderse en España y fuera.
- Es viable para una sola persona.

## 1. Resumen por idea

| Idea | Señal de demanda (competidores) | ¿Hay hueco? | Veredicto |
|---|---|---|---|
| **Dividir la cuenta en la mesa** (escanear el ticket, cada amigo marca lo suyo) | Tricount 10M+ y Splitwise 10M+ instalaciones, Splid 1M+, Scan & Split Bill 100K+ | Sí. Ver la sección 2. | ✅ **Finalista** |
| **Bloqueador de apps / tiempo de pantalla** | StayFree 10M+, AppBlock 10M+ (con compras in-app), ScreenZen 1M+, Opal 1M+. En iOS: one sec (15K valoraciones DE), Opal (14K FR) | Sí, en un nicho. Ver la sección 3. | ✅ **Finalista** |
| Marcador de pádel con reloj | La mejor tiene 50K+ (Marcador de Pádel y torneos). Playtomic tiene 1M+, pero sirve para reservar pista | Mercado pequeño y poco monetizable. La interfaz del reloj sería 100% nativa, así que aporta poco como proyecto React Native | ❌ |
| Mantenimiento del coche / ITV | Drivvo 5M+, Simply Auto 500K+, CARFAX (129K valoraciones US) | El ángulo ITV/DGT es solo español y queda pegado a Fuelvo: no es un dominio nuevo | ❌ (posible módulo de Fuelvo) |
| Escáner de alérgenos | Decenas de clones con 0 valoraciones. Gluten Free Scanner 100K+ | Saturado de clones. Además tiene riesgo legal y de salud | ❌ |
| Guardar garantías y tickets | **Todas** las apps del top tienen entre 0 y 6 valoraciones, en los 6 países | Nadie ha conseguido usuarios: no hay demanda demostrada | ❌ |
| Comparador de precios de supermercado | idealo 10M+, kaufDA 10M+. En España: SuperPrecios 1K+ | Necesita los datos de los supermercados (scraping con riesgo legal) y compite con gigantes | ❌ |

## 2. Finalista A: dividir la cuenta del restaurante en la mesa

**Qué falla en la competencia (reseñas negativas de Google Play US):**
- **Splitwise** (76 de 100 reseñas negativas): el muro de pago acumula el **46 %** de las quejas (*"You can't add more than 4 expenses a day without paying"*). Los anuncios suman otro 25 %. El salto a Pro es caro.
- **Tricount** (66 de 100 negativas):
  - La mayoría son caídas y fallos de sincronización (*"app doesn't load on a Sunday evening. Invest in servers"*, *"crashing and lost all data"*).
  - Hay quejas de saldos que no suman cero.
  - Una pide literalmente esta idea: *"Thought it would scan Restaurant receipts so different lines could be assigned to different people… but doesn't."*
- **Clones con IA** (Split the Bill, TallyBill, BillSplitter AI, Tiqueo en ES…): decenas, casi todos con 0 valoraciones. Que exista una app de escanear y dividir no basta para ganar usuarios.

**Diferencial posible:**
1. **Cada amigo marca lo suyo desde su móvil, sin instalar nada,** escaneando un QR que abre la versión web hecha con Expo Router.
   - Cada uso enseña la app a 3-6 personas. Es el bucle de crecimiento que no tienen los clones.
2. **El ticket se lee en el propio móvil, gratis y sin conexión.** Ataca justo el 46 % de quejas de Splitwise (el muro de pago) y la dependencia del servidor de Tricount.
3. **Pensada para España primero:** tickets con IVA y "uds", importe listo para Bizum, comidas largas entre grupos.

**Riesgos:**
- Monetizar es difícil: los usuarios odian los muros de pago. Lo realista es un pago único o propinas.
- El nicho es sobre todo para portfolio y crecimiento orgánico, no para facturar mucho.
- Los incumbentes podrían copiar la función.

**Backend: sí está justificado.** La sesión compartida por QR necesita tiempo real entre varios móviles y la web.
- Stack: **NestJS + WebSocket + PostgreSQL** en Docker Compose, de momento en localhost.
- La lectura del ticket y el historial siguen en el móvil.

## 3. Finalista B: bloqueador de apps para un nicho

**Qué falla en la competencia:**
- **AppBlock** (27 de 100 negativas):
  - El **35 %** de las quejas es que se salta fácil (*"Easy bypass with emergency mode"*).
  - El **25 %** son cobros inesperados (*"I bought a one-time… now premium"*).
  - Además, demasiadas notificaciones.
- **Opal** (21 de 100 negativas):
  - Login obligatorio y una intro forzada.
  - Precio poco transparente (*"predatory practices"*).
  - El permiso de accesibilidad se desactiva solo en Xiaomi/HyperOS.
  - No tiene protección contra desinstalar.

**Diferencial posible:**
- **Ir a un nicho concreto.** Los nichos funcionan aquí: *Khushu* (bloqueador para la oración) tiene 3.8K valoraciones en FR y *BibleScroll* 388 en MX.
- La opción natural en España: **opositores y estudiantes**. Por ejemplo, bloqueos ligados a un horario de estudio, rachas y un modo examen difícil de saltar.
- Sin login, con un precio claro de pago único y sin perder el bloqueo al reiniciar.

**Puntos fuertes:**
- Tiene **la monetización más probada** de todas las ideas: las suscripciones ya funcionan en el sector.
- Es **el mayor reto nativo:**
  - En iOS: FamilyControls, más extensiones `DeviceActivityMonitor` y `ShieldConfiguration` mediante config plugin.
  - En Android: UsageStats y AccessibilityService.

**Riesgos:**
- La categoría está muy saturada.
- Apple tiene que aprobar el permiso *Family Controls (Distribution)* para publicar.
- Gran parte del código es nativo y no React Native, aunque justo eso es lo que mejor se paga en un perfil senior de RN.

**Backend: no hace falta.** Todo funciona en local.

## 4. Puntuación (1 = malo, 5 = bueno; en esfuerzo, 5 = menos esfuerzo)

| Criterio | A. Dividir en la mesa | B. Bloqueador de nicho |
|---|---|---|
| Demanda demostrada | 4 | 5 |
| Problema sin resolver (según reseñas) | 4 | 4 |
| Diferenciación posible | 4 (QR sin instalar + gratis + ES) | 3 (nicho) |
| Monetización | 2 | 4 |
| Encaje España | 5 | 4 (opositores) |
| Encaje internacional | 4 | 4 |
| Valor para el CV de React Native | 5 (cámara, módulo nativo, web, tiempo real, backend) | 4 (nativo muy profundo, menos React Native) |
| Esfuerzo y riesgo | 3 | 2 (permiso de Apple y extensiones) |
| **Total** | **31** | **30** |

## 5. Recomendación

**A. Dividir la cuenta en la mesa**, con España primero y en inglés después.
- Gana por valor de portfolio React Native, por el bucle de crecimiento del QR y porque obliga a montar un backend justificado.
- Si lo que priorizas es **que la app genere ingresos**, elige **B**: tiene la monetización más probada, pero más riesgo y más saturación.

**MVP de A:**
1. Escanear el ticket y leerlo en el móvil, con las líneas editables.
2. Asignar las líneas a personas, con partes comunes y propina.
3. QR que abre la web: los amigos marcan sus líneas y lo ves en tiempo real.
4. Resumen de quién debe cuánto, listo para Bizum, más el historial en el móvil.

**Qué tiene que pasar para ir a store:**
- Durante 2 semanas, en TestFlight o en prueba interna de Play, usarla en **10 o más comidas reales**.
- En ellas, que **al menos el 60 % de los invitados que escanean el QR complete su parte**.
- Y que **al menos 3 personas que no te conocen** la pidan o la reutilicen.

Si no se cumple, se queda como proyecto de portfolio en GitHub.

## 6. Revisión de la competencia (10 de diciembre de 2026, tras construir el MVP)

Antes de decidir si ir a las tiendas, se buscó otra vez quién hace "cada amigo marca lo suyo desde su
móvil, sin instalar nada", el diferencial de la sección 2. Esta vez se miraron funciones dentro de
apps grandes, webs y bancos, no solo apps de la categoría.

| Quién | Qué hace | Fuente |
|---|---|---|
| **Splitwise Itemize** (14 de octubre de 2026) | Gratis. Foto del ticket; solo una persona necesita la app, los demás entran por QR sin descargar nada ni registrarse. Hoy en EE. UU. y Reino Unido, "con planes de llegar a más mercados en los próximos meses" | [nota de prensa](https://www.splitwise.com/press/splitwise-launches-new-feature-that-takes-the-awkwardness-out-of-splitting-the-check) |
| **Revolut** | Dentro de "Dividir la cuenta": escanea el ticket, asigna cada producto y cobra en la misma app | [ayuda de Revolut](https://help.revolut.com/es-ES/help/transfers/internal-transfers/splitting-bill-using-receipts/) |
| **Snapatab** | Web gratis en español: foto, QR, cada uno marca lo suyo en el navegador, con Bizum e IVA | [blog de Snapatab](https://www.snapatab.com/es/blog/how-to-split-restaurant-bill-by-item) |
| **ticketsplit.app** (WAD, México) | Web: mesa virtual por QR, cada uno anota lo suyo. **Usa nuestro nombre de trabajo** | [ticketsplit.app](https://ticketsplit.app/) |
| Tab, Tab.team, Snapplit (open source), SnapFair | Escanear y reclamar por enlace o QR | [Tab](https://apps.apple.com/app/id595068606), [Tab.team](https://alternativeto.net/software/tab-team/about/), [Snapplit](https://www.producthunt.com/products/snapplit) |
| Pago en mesa de los restaurantes (Yumminn, TPVs) | El comensal escanea el QR de la mesa y paga sus platos | [Techni-Web](https://techni-web.es/blog/pagos-con-codigos-qr/), [Nexho](https://www.somosnexho.com/articulos/como-funciona-el-pago-en-mesa) |

**Qué queda del diferencial de la sección 2:**
1. El QR sin instalar ya no es nuestro: lo tiene Splitwise gratis, y llegará a España.
2. Leer el ticket en el móvil y sin conexión no lo nota el usuario.
3. "España primero" lo cubre ya Snapatab, y Revolut está en los móviles de nuestro público.
4. El riesgo de la sección 2, "los incumbentes podrían copiar la función", ya se ha cumplido.

**Decisión del dueño del producto:** no publicar en las tiendas. TicketSplit queda como proyecto de
portfolio público, con builds para testers (TestFlight, prueba interna de Play y un APK en GitHub
Releases; ADR 0008). La métrica de la sección 5 se mantiene: si los testers la cumplen, se vuelve a
plantear. Si eso pasara, el nombre habría que cambiarlo antes de crear las fichas de las tiendas.
