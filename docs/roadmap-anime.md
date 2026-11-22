# Roadmap de vocabulario para dos episodios

El objetivo editorial es cubrir el **60 % de las apariciones de palabras de contenido** en dos episodios con el mismo vocabulario de YaldaLang. Los episodios de control son *My Hero Academia* E2 y *Jujutsu Kaisen* E2. El piloto cubre 84 de 918 apariciones en el primero y 114 de 1.235 en el segundo. Los porcentajes de esta página se usan para planificar el curso.

## Inventario y ritmo de producción

El ranking agrega palabras de contenido de los diez PDF de referencia. Cada lema cuenta por sus apariciones, y se ordena por frecuencia global. Se saltan los lemas que ya aparecen en el currículo y los que solo se detectan como nombres propios. Los nombres propios siguen en los denominadores. La lista conserva interjecciones porque son parte de la escucha coloquial. El inventario describe lemas, así que el guion debe comprobar que la acepción y la forma que se enseñan corresponden al uso objetivo.

El mismo prefijo de **314 lemas adicionales** da **66,7 % en MHA E2 y 60,0 % en JJK E2**. A ocho altas por capítulo, el presupuesto es de **40 capítulos adicionales**, unas **220 sesiones** contando clímax y prácticas de cierre. Es una proyección que supone una tarjeta por lema y que se aprende el inventario completo de cada entrega. Las palabras de mundo que queden fuera del ranking, las acepciones que haya que enseñar por separado y los cambios de ritmo pueden aumentar el presupuesto. [Inventario por prioridad](../tools/corpus/roadmap-60.csv)

| Capítulos del camino | Lemas nuevos acumulados desde el piloto | MHA E2 | JJK E2 | Historia y trabajo de japonés |
|---|---:|---:|---:|---|
| 1–2 · Piloto | 0 | 9,2 % | 9,2 % | El reflejo del andén, la estación y la pista del plano. |
| 3–10 · De la plaza a las torres | 64 | 43,2 % | 36,2 % | Completar los tres capítulos troncales de N5 y entrelazar misiones breves de testigos y entrenamiento. Dar prioridad a verbos de acción, referentes, preguntas y reacciones de escucha. |
| 11–18 · El puente de los nombres | 128 | 53,1 % | 45,5 % | Cuatro capítulos troncales de N4 más escenas de investigación, preparación y recuperación. Practicar intención, citas, condiciones y lo que cada testigo sabe. |
| 19–26 · Encargos de la ciudad | 192 | 58,8 % | 51,3 % | Una serie de encargos breves en comercios, estaciones y barrios. Alternar ayuda cotidiana y patrulla. Usar pasado, instrucciones y comparaciones para resolverlos. |
| 27–34 · Voces del turno nocturno | 256 | 63,1 % | 56,4 % | Casos contados por voz, radio y cara a cara. Recuperar las mismas palabras con otros hablantes, reducciones casuales y motivos contradictorios. MHA E2 supera el 60 % a partir de 210 altas. |
| 35–42 · La red de guardianes | 314 | **66,7 %** | **60,0 %** | Misiones donde las células comparten pistas, con conversaciones de negociación, consecuencias y decisiones en grupo. Reservar escenas originales de escucha a ritmo natural para comprobar transferencia. |

Los tres próximos capítulos troncales siguen la plaza de las caras iguales, el coste del hilo y la voz de Sen’na. Para iniciar la primera tanda editorial se revisan los puestos prioritarios de verbos, reacciones y referencias. Por ejemplo, する, 言う, いる, いい y なる se pueden repartir entre los testimonios de la plaza y las decisiones del equipo. Las palabras muy asociadas a un solo episodio, como 個性 o 呪い, llevan una escena original con una acepción explícita. Si su acepción relevante queda fuera del guion, se registra como pendiente y se vuelve a calcular la cobertura real antes de cerrar la entrega.

## Cómo se cierra cada entrega

- Cada sesión presenta una o dos palabras en contexto y admite tres cuando el guion lo necesita. Cada tarjeta tiene audio, una aparición en diálogo y al menos una recuperación en una sesión posterior. El mazo permite empezar a repasar tras la primera sesión.
- Cada forma tiene un patrón y una explicación visible de una línea. Los ejemplos ampliados quedan desplegables. Se cruza el [mapa de formas N5 y N4](curriculum.md#4-progresión) con las escenas de presentación y práctica antes de pasar a producción.
- Las escenas troncales conservan su clímax y su práctica de cierre. Los encargos cortos permiten aumentar el vocabulario sin alargar el mismo episodio ni repetir el mismo ejercicio.
- Al cerrar cada bloque se mide el **contenido realmente compilado** con `benchmark.py`. El inventario ordenado se puede regenerar con `roadmap.py`. Los lemas programados son un presupuesto y el resultado del compilador es el que cuenta como avance.
- Se conserva la meta de comprensión de **seis de diez hechos** del episodio con subtítulos japoneses al cerrar N5. Esa meta se evalúa con alumnos. Los capítulos 3–5 de N5 siguen siendo el primer corte gramatical y el programa posterior amplía el vocabulario para el 60 % léxico. [Protocolo de prueba](../tools/corpus/README.md#prueba-con-personas)
