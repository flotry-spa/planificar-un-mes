# Planificar un mes · 1.0.0

**Usar en el navegador, sin descargar:** [¿Cuánto cobrar por mis clases?](https://flotry-spa.github.io/planificar-un-mes/clases.html) · [¿Cuántos bloques puedo reservar al mes?](https://flotry-spa.github.io/planificar-un-mes/canchas.html). Cada página trae el código para incrustarla en otro sitio. Los cálculos se hacen en el navegador y no se envían datos.

Descomprime el conjunto y abre index.html en un navegador con JavaScript. Mantén motor.js junto al HTML. No hay cuenta, dependencias de red, telemetría ni almacenamiento de datos por la herramienta. No introduzcas información personal. Cambiar de modelo borra los campos.

## Dos ejercicios para reproducir

1. En Clases pulsa Cargar ejemplo ficticio y Calcular. Cuatro clases de 10 000 CLP dan una mensualidad de 40 000 CLP por alumno. Con seis alumnos simultáneos y gastos de 40 000 CLP quedan 200 000 CLP. Si cambias a individual son 24 sesiones. ¿Cuánto cambia el saldo? La meta suma los gastos al importe deseado y reparte el total entre clases por alumno y alumnos, redondeando el mínimo hacia arriba a pesos enteros. Sin alumnos no hay mínimo calculable.
2. En Canchas usa el ejemplo. Dos canchas, tres días semanales, dos horas punta y seis valle con bloques de una hora producen una capacidad mensual media de 208 bloques. Se proyectan 130 reservas y quedan 78 bloques valle libres. Con 6 y 3 minutos por reserva se estiman 13 y 6,5 horas de coordinación. Invierte los minutos y comprueba el signo de la diferencia. Solo se admiten bloques completos por franja. Se aproxima el mes como 52/12 semanas. La inasistencia sin cobro reduce el ingreso y las horas utilizadas, sin eliminar la coordinación.

Ambos ejercicios usan supuestos ficticios, sin separar impuestos. Las cantidades en CLP son ejemplos para entender la operación. En pantalla se redondea a dos decimales. No hay acceso a agendas ni transacciones.

## Interfaz para asistentes locales

Con Node 22, desde la carpeta extraída, en una consola que permita redirección de entrada estándar:

    node motor.js clases < clases.json
    node motor.js canchas < canchas.json

En PowerShell, por ejemplo:

    Get-Content -Raw clases.json | node motor.js clases

Envía por stdin un único objeto JSON de hasta 4096 bytes con la misma estructura del ejemplo. No envíes otros parámetros, identificadores ni texto libre. Se entrega JSON en stdout con version, modelo, simulacion y result. El código 2 indica datos inválidos. El modelo de canchas se limita a un escenario por bloques, sin separar impuestos. Usa mode igual a bloque y vat igual a no. Para calcular el mínimo sin fijar precio de clase usa pricePerLesson igual a null. Con POSIX se verifica la integridad con sha256sum -c SHA256SUMS.txt desde esta carpeta, después de comprobar la huella del ZIP con su custodio.

Fuentes de cálculo de esta versión: CuentaCuota, estimateLessonPlan y VOROV, project. El responsable de la entrega conserva las versiones exactas y huellas de los originales. Ver LICENSE y NOTICE para el alcance exacto.


## Usar en tu web

Aloja los archivos juntos en una carpeta estática propia con HTTPS. Sin enviar campos por URL, elige una de estas dos vistas. La primera estima el mínimo de una mensualidad para docentes y la segunda compara franjas y tiempo de administración para recintos. No se realizan cobros ni reservas. La persona que usa la calculadora decide sus valores. Cada vista funciona también como enlace directo a su fragmento.

    <iframe title="Planificar mensualidades de clases" src="./index.html#clases" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="lazy" width="100%" height="900"></iframe>

    <iframe title="Planificar ocupación de canchas" src="./index.html#canchas" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="lazy" width="100%" height="900"></iframe>

