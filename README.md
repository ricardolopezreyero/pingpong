# 🏓 Ping Pong XTMO

**El organizador de torneos de ping pong para tu grupo.**  
Sin instalación. Sin cuentas. Abre en el navegador y juega.

🔗 **[Abrir la app →](https://ricardolopezreyero.github.io/pingpong)**

---

## ¿Qué hace?

Llevas el marcador en tiempo real mientras juegas, la app hace el resto: lleva la tabla, calcula el ELO, genera las parejas y guarda el historial.

Pensado para grupos de amigos, oficinas o clubes informales que se reúnen seguido a jugar.

---

## Cómo funciona un torneo

**1. Agrega a los jugadores**  
Entra a **Jugadores**, escribe los nombres, sube fotos si quieres. La app recuerda el ELO histórico de cada uno.

**2. Inicia el torneo individual**  
Round-robin automático: todos contra todos. Elige el formato (1 juego o mejor de 3/5). Asigna el número de mesas disponibles.

**3. Lleva el marcador en vivo**  
Inicia un partido, anota punto a punto o directo al final. El cronómetro corre solo. Puedes pausar, retomar y editar resultados.

**4. Genera los dobles**  
Al terminar los individuales, la app empareja automáticamente según el ranking — el primero y el último juntos, el segundo y el penúltimo, así hasta abajo. Sigue el mismo flujo para registrar los partidos.

**5. ¿No quieres dobles hoy?**  
Sin problema. Al terminar los individuales puedes elegir terminar la liga ahí.

---

## Funciones principales

### 🏆 Ranking ELO acumulado
Cada jugador empieza en 1000 puntos. El ELO sube al ganar contra rivales mejor rankeados y baja al perder contra rivales más bajos. Se acumula entre sesiones — después de varios torneos refleja con precisión quién manda.

### 📊 Récord Head-to-Head
Toca el nombre de cualquier jugador (en la tabla, en los chips, en el ranking ELO) para ver su historial completo contra cada rival: victorias, derrotas, porcentaje, y cada partido individual con marcador, duración y en qué liga fue. Cruza todos los torneos históricos.

### 🗂 Múltiples ligas
Crea y guarda ligas por separado: Liga de la oficina del lunes, Liga del fin de semana, Liga de verano. El ELO es global y se acumula entre todas. Cambia entre ligas con un toque.

### ⏱ Estadísticas de tiempo
Al terminar cada torneo, en la Tabla aparecen stats de cada jugador: tiempo total en cancha, promedio por partido, partido más rápido y más lento.

### 🏁 La Carrera (ranking por puntos de la temporada)
Venir vale 50 puntos y no se le quitan a nadie. Por lugar en singles: 100 · 90 · 80 · 50 · 40 · 30 · 20 · 10 · 5 · 5. Los 3 primeros defienden la siguiente noche: si faltan pierden los puntos de su lugar; si vienen y quedan más abajo, pierden 50. La temporada es el año. Botón **🏆 Ranking**, en versión completa (noche por noche) y simple.

### ⚔️ Eliminatorias (eliminación directa, con handicap opcional)
Cuadro para 2 jugadores o más, sembrado con el ranking: el 1 y el 2 solo se pueden topar en la final. Se toca un partido para jugarlo o poner el marcador. Con **handicap**, la app analiza los partidos recientes de cada pareja y calcula con cuántos puntos empieza el que llega abajo (máximo 5, ajustable a mano).

- **Con el cuadro armado**: se arrastran jugadores con el mouse para cambiarlos de lugar, y la placa **⚖️ Con / Sin handicap** se prende o apaga (al prender sale el show con cada cruce). Todo eso se puede hasta que se marca el primer partido; después la placa queda fija y para cambiarla hay que armar un cuadro nuevo.
- **Marcador en grande**: un partido en juego se abre a pantalla completa; se toca la mitad del que ganó el punto (o ← →, Enter confirma). Avisa punto de juego y de partido, y al terminar sale el ganador en grande antes del siguiente cruce.
- **¿Se va alguien? ¿Llegó alguien?**: antes de empezar, sale o entra del cuadro y se reacomoda solo. Ya empezado, el que se va pierde por W.O. su partido pendiente o en juego (si regresa a tiempo, se deshace) y el que llega tarde entra en un lugar libre frente a alguien que pasaba directo, mientras ese no haya jugado.

### 👥 Dividir en 2 grupos (torneos grandes)
Cuando son muchos jugadores, un round-robin de todos contra todos genera demasiados partidos y el torneo se alarga. Con **Dividir en 2 grupos**, cada quien juega solo dentro de su grupo (la mitad de partidos) y el torneo dura mucho menos.

- La app **sugiere los 2 grupos equilibrados por ELO** (los mejores quedan repartidos) y tú puedes **mover jugadores** de un grupo a otro antes de empezar.
- Cada grupo juega su propio round-robin; ves **ambos tableros al mismo tiempo**.
- **Fase final:** al terminar los dos grupos, **solo los 2 primeros lugares de cada grupo** pasan, y se cruzan en semifinales:
  - **Semifinal 1:** 1° del Grupo A  vs  2° del Grupo B
  - **Semifinal 2:** 1° del Grupo B  vs  2° del Grupo A
  - Los **ganadores de las semifinales juegan la Final** (definen 1° y 2° lugar).
  - Los **perdedores de las semifinales juegan por el 3er lugar** (definen 3° y 4°).

### 📥 Exportar e imprimir
Descarga el cuadro de resultados como imagen PNG o PDF — listo para compartir por WhatsApp o pegar en la pantalla.

### ⚑ Si alguien no llega o se va
Cada partido (pendiente o en vivo) tiene un botón **W.O.** para darlo por ganado al rival cuando alguien no se presenta o abandona — funciona también en semifinales y final. Si un jugador se retira del torneo completo, todos sus partidos pendientes se marcan W.O. a favor del rival y deja de contar para la fase final.

### 🔒 Tus datos se quedan contigo
Todo se guarda en el navegador (localStorage). Opcional: inicia sesión con Google para respaldar en la nube y acceder desde otro dispositivo.

---

## Empezar

1. Entra a **[ricardolopezreyero.github.io/pingpong](https://ricardolopezreyero.github.io/pingpong)**
2. Agrega los jugadores
3. Presiona **Iniciar Torneo Individual**

No hay nada que instalar.

---

## Dispositivos

Funciona en teléfono y computadora. El marcador en tiempo real está optimizado para usarse desde el teléfono junto a la mesa mientras se juega.

---

## Créditos

Hecho por Ricardo López Reyero.  
Un archivo HTML, sin dependencias externas.

## Correos al terminar un torneo

Al cerrar singles, dobles o eliminatorias, la app espera 3 minutos (por si hay que corregir un marcador o detenerlo) y le manda los resultados a cada jugador con correo, con su PDF. Después de singles o eliminatorias sale otro correo con La Carrera; los dobles no la mueven. Cada quien elige cuáles quiere en su ficha (todos prendidos de inicio). El envío se prende por cuenta en la tabla `ajustes` (`correos_activos`) y nace apagado.

Salen de `pingpong@capitaltorreon.com`, con fotos y ligas en `pingpong.capitaltorreon.com`. Todos llevan versión en texto llano; a Yahoo, Prodigy y otros proveedores viejos les llega una versión sencilla (sin fotos ni tablas) con la sugerencia de cambiarse a Gmail.
