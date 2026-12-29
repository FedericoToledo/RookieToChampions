// Cada bloque comparte dos perfiles de consecuencias. Cada fila tiene sus propias decisiones.
export type Effect = 'moral' | 'quimica' | 'dinero' | 'fama' | 'idolatria' | 'fatiga' | 'forma' | 'disciplina' | 'liderazgo' | 'confianza' | 'pase' | 'resistencia';
function group(category: string, a: Effect, b: Effect, rows: string) {
    return rows.trim().split('\n').map(line => { const [title, story, one, two] = line.trim().split('|'); return { category, title, story, choices: [{ label: one, key: a }, { label: two, key: b }] }; });
}
export const events = [
    ...group('Vestuario', 'quimica', 'liderazgo', `
Mate amargo|El capitán dejó al novato cebando solo después de una pérdida.|Sentarte a cebar con él|Frenar la cargada
Dos escuchas|El base y el pívot se pisan en cada cortina. Te buscan por separado.|Organizar una cena|Juntar a los dos en la pizarra
La colecta|El utilero perdió el bolso de los viajes. El club tarda en responder.|Compartir el tuyo|Armar una vaquita
Música de visitante|La mitad del grupo odia la lista del capitán. Faltan ocho horas de ruta.|Prestar auriculares|Repartir turnos de DJ
Falta técnica|Un compañero se va expulsado y tira la camiseta en el túnel.|Acompañarlo al vestuario|Pedirle que vuelva por ella
Mesa chica|Los titulares reservaron un asado y se olvidaron del banco.|Comer con los suplentes|Cambiar la reserva
Un par de más|El juvenil calza 48 y llegó con zapatillas prestadas dos talles menos.|Conseguirle las tuyas|Reclamar talles al club
Cama cucheta|El micro quedó varado. Hay cuatro camas para doce.|Dormir en el piso con los pibes|Armar relevos de descanso
La foto oficial|El fotógrafo dejó afuera al lesionado que viaja con ustedes.|Sacarte otra con él|Pedir que repitan la foto
Viento en contra|Van cinco minutos sin convertir. Todos miran el piso.|Chocar las manos uno por uno|Pedir minuto y tomar la palabra`),
    ...group('Familia', 'moral', 'disciplina', `
Los ravioles|Tu abuela puso la mesa para veinte. El lunes hay doble turno.|Quedarte hasta el postre|Volver con una vianda
La mudanza|En casa te piden ayuda justo antes del gimnasio.|Cargar cajas con tu hermano|Coordinar el flete desde el club
Primera fila|Tu viejo se pelea con el árbitro desde la tribuna.|Dedicarle el próximo doble|Marcarle el límite
El cumple|Tu hermana cumple quince la noche previa a un viaje.|Bailar el vals|Grabar un saludo desde la concentración
La bicicleta|Tu sobrino quiere que le saques las rueditas en tu día de descanso.|Ir a la plaza|Respetar la recuperación
El kiosco|Tu mamá necesita una mano en el local y te toca mirar videos del rival.|Atender el mostrador|Estudiar y cubrir el domingo
El perro del club|Apareció un cachorro debajo de la tribuna. En casa lo quieren adoptar.|Llevarlo con vos|Buscarle un hogar cerca
Viejo televisor|Encontraste un VHS con tu primer partido en mini.|Mirarlo en familia|Analizar cómo cambió tu tiro
La visita|Llegaron tus primos sin avisar y querés dormir temprano.|Mostrarles la ciudad|Dejarles un mapa y descansar
Un pasaje|Queda un lugar en el auto familiar que vuelve al pueblo.|Viajar de sorpresa|Cumplir con la rutina del sábado`),
    ...group('Prensa', 'fama', 'quimica', `
Micrófono abierto|Te preguntan quién tendría que tirar la última.|Pedir la pelota al aire|Bancar al que quede solo
Tapa del lunes|El diario te ofrece una producción después de una remontada colectiva.|Posar con la red|Llevar al quinteto
El audio|Se filtró una discusión del vestuario. Una radio te llama en vivo.|Contar tu versión|Acordar un comunicado grupal
La firma|Una revista quiere una columna semanal sobre lo que pasa en los viajes.|Escribir la primera|Ceder la columna al plantel
Tres cámaras|Después de un triple de mitad de cancha te esperan todos los canales.|Recrear el tiro|Buscar al que dio el pase
El apodo|El relator te bautizó con un nombre que ya usa un compañero.|Adoptarlo con humor|Aclarar quién llegó primero
Sin filtro|Un periodista te da veinte segundos para contestarle al rival.|Mandarle un desafío|Hablar del trabajo defensivo
La encuesta|Te votaron figura y el interno metió veinte rebotes.|Agradecer en vivo|Compartir la mención
Una toma|Hay que grabar la apertura de la liga en un solo intento.|Probar una pirueta|Ensayar una jugada en grupo
La conferencia|Después del partido preguntan por el último cambio del técnico.|Opinar sin vueltas|Respaldar al banco`),
    ...group('Hinchada', 'idolatria', 'forma', `
La bandera|Los pibes pintan un trapo gigante al lado de la cancha auxiliar.|Dar una mano con el rodillo|Practicar el tiro de esquina
El playón|Reabrió la canchita donde arrancaste. Te invitan a cortar la cinta.|Volver al barrio|Preparar el debut
La fila|Hay cuarenta chicos esperando una firma y cierra el gimnasio.|Firmar hasta el último|Entrar a tirar
La caravana|La hinchada acompaña el micro hasta la ruta.|Bajar a saludar|Hacer movilidad en el fondo
La cábala|Te piden que tires de espaldas antes de cada entrada en calor.|Sumar el ritual|Mantener tu rutina
El mural|Falta tu huella en la pared de la sede. La pintura se seca en una hora.|Salir para la sede|Terminar las series
Campaña de socios|El club necesita gente para recorrer los barrios el sábado.|Golpear puertas|Trabajar con el preparador
A puro bombo|El ensayo de la murga se superpone con tu práctica individual.|Aprender el ritmo|Cambiar de cancha y seguir
Una promesa|Un hincha viajó mil kilómetros para jugarte un mano a mano.|Aceptar el desafío|Reservar las piernas
La peña|Inauguran una filial a tres horas de viaje. Al otro día hay amistoso.|Ir con la camiseta|Quedarte a entrenar`),
    ...group('Patrocinio', 'dinero', 'idolatria', `
La suela|Una marca quiere vender tu modelo de zapatillas a precio de lujo.|Cobrar regalías|Pedir una edición popular
Botella fría|Te ofrecen exclusividad de bebida en el campus barrial.|Cerrar el acuerdo|Dejar agua gratis
La vidriera|Un negocio quiere tu primera camiseta para una campaña.|Alquilarla por un mes|Donarla al museo
El aviso|Una cadena quiere filmar en el buffet histórico del club.|Cobrar por el rodaje|Invitar a las familias
La escuelita|Una empresa ofrece financiar tus clínicas si cobra entrada.|Vender abonos|Abrir las puertas
Color prohibido|Las zapatillas nuevas tienen los colores del clásico rival.|Aceptar el bono|Usar las de siempre
La subasta|Una casa de colección pide la pelota firmada del debut.|Escuchar la oferta|Sortearla entre socios
Contrato digital|Una app quiere cobrar por tus saludos de cumpleaños.|Activar el servicio|Grabar diez gratis
La tribuna|Una marca quiere poner su nombre al sector popular.|Ser la cara del anuncio|Defender el nombre de siempre
Edición limitada|Tu primera línea de buzos se agotó. Queda una caja.|Rematarla en línea|Repartirla entre los minis`),
    ...group('Rivalidad', 'confianza', 'disciplina', `
El túnel|Tu rival te espera para apostar quién mete más triples.|Aceptar a cara de perro|Seguir caminando
La mirada|Te festejan un tapón a centímetros de la cara.|Pedir la revancha|Volver a marcar
El saludo|El capitán rival te dejó con la mano estirada.|Sonreír a la tribuna|Saludar al resto
El desafío|Un escolta asegura que sólo anotás con cortinas.|Encararlo sin ayuda|Respetar el sistema
La raya|El rival pisa la línea durante tu libre y te susurra el porcentaje.|Guiñarle un ojo|Repetir los tres piques
El espejo|Copiaron tu festejo después de ganarte un amistoso.|Inventar uno mejor|Mirar los errores del video
Sin espacio|Te marcan hasta cuando vas a tomar agua.|Pedir aislamiento|Jugar de señuelo
El clásico chico|El goleador de inferiores dice que ya puede sentarte en el banco.|Jugarle a once|Esperar la práctica formal
Cruce de bancos|Los suplentes rivales cuentan cada tiro que errás.|Tirar desde más lejos|Buscar tu zona
Cartel en la ruta|Un pasacalles te desafía a ganar de visitante.|Sacarte una foto ahí|Llegar temprano al estadio`),
    ...group('Entrenamiento', 'pase', 'resistencia', `
La persiana|Quedan diez minutos de luz y el técnico te deja elegir.|Pases a una mano|Pasadas de fondo
Cancha mojada|Una gotera dejó media cancha inutilizable.|Usar la pared del fondo|Subir las escaleras
Invitado de lujo|Un base retirado y un maratonista comparten la clínica.|Aprender el pase picado|Probar el circuito largo
La plaza|Se cortó la luz en el club y hay dos grupos en la plaza.|Jugar tres contra tres|Dar vueltas al lago
Pelota pesada|El preparador apareció con una pelota medicinal.|Lanzarla en parejas|Correr con peso
Dos estaciones|Hoy hay práctica libre con los juveniles.|Armar un rondo|Liderar la carrera
Sin pique|El entrenador prohíbe driblar durante media hora.|Moverla de primera|Cortar sin parar
El reloj roto|El tablero se quedó fijo en veinticuatro segundos.|Ensayar asistencias ciegas|Jugar posesiones largas
Arena caliente|La pretemporada se muda a la playa.|Probar pases con viento|Correr por la orilla
La soga|El utilero trajo una soga enorme para el equipo.|Pasar por encima de la cuerda|Saltar en intervalos`),
    ...group('Redes', 'fama', 'moral', `
El recorte|Un video tuyo errando solo se hizo viral.|Subir la revancha|Silenciar el teléfono
El directo|Te invitan a transmitir la previa desde el hotel.|Prender la cámara|Jugar al truco
Una tendencia|Los hinchas imitan tu rutina de libres.|Compartir los mejores|Guardar los más graciosos
La cuenta|Un fan te dedica una página de estadísticas diarias.|Darle una entrevista|Dejar de mirar números
Día libre|Quieren filmar cómo descansás después del clásico.|Mostrar tu casa|Salir sin celular
El mensaje|Un músico compuso una canción sobre tu último doble.|Aparecer en el video|Escucharla con amigos
Sin señal|El micro se quedó sin internet salvo por tu teléfono.|Relatar el viaje|Armar un torneo de cartas
Filtro nuevo|La liga lanzó un filtro con tu peinado.|Subir un tutorial|Probarlo con tus hermanos
El reto|Un creador te desafía a embocar desde la tribuna.|Transmitir el intento|Probar a puertas cerradas
La contraseña|Recuperaste tu blog de cuando jugabas en mini.|Publicar el archivo|Leerlo con tu viejo`),
    ...group('Entrenador', 'liderazgo', 'forma', `
La pizarra|El técnico llega tarde y dejó un marcador arriba de la mesa.|Explicar la jugada|Arrancar la entrada en calor
El reemplazo|El asistente se enfermó antes de la práctica de minis.|Dirigir el grupo|Entrenar con ellos
Cambio de plan|El DT quiere probar una zona que nadie conoce.|Ordenar las marcas|Pulir los desplazamientos
El banco|Te toca descansar en el amistoso del viernes.|Dar indicaciones|Hacer bici al costado
El video|Hay dos horas de grabación del próximo rival.|Resumirlas para todos|Ensayar contra su defensa
Voz de mando|El capitán perdió la voz justo antes del salto.|Cantar los sistemas|Concentrarte en tu marca
Prueba abierta|Buscan un base para completar la práctica.|Evaluar candidatos|Jugar de base
Turno doble|El cuerpo técnico ofrece una hora extra opcional.|Coordinar el grupo|Trabajar la mecánica
Libreta vieja|El utilero encontró los sistemas del último campeón.|Adaptar uno al plantel|Repetir los cortes
Tiempo muerto|Quedan doce segundos de práctica. El DT te mira.|Dibujar la salida|Practicar la recepción`),
    ...group('Mercado', 'dinero', 'quimica', `
La gira|Un combinado privado te invita a jugar en la costa.|Cobrar el amistoso|Quedarte con el plantel
El campus|Podés trabajar una semana afuera durante el receso.|Aceptar la oferta|Entrenar con el novato
La prima|Hay un bono por productividad individual.|Pedirlo en efectivo|Armar un fondo común
Vuelo de vuelta|El agente ofrece cambiar tu pasaje por uno con escala y compensación.|Cobrar la diferencia|Volver en grupo
Piso compartido|Tu departamento tiene un cuarto libre y llega un refuerzo.|Alquilarlo por temporada|Recibir al nuevo
La propuesta|Un club te paga por observar juveniles en vacaciones.|Ir como veedor|Acompañar a los pibes de acá
El pase caído|Se cayó una transferencia y quedó una comisión disponible.|Reclamar tu parte|Financiar la cena del equipo
Premio sorpresa|Un socio ofrece un premio al que más entrene.|Anotarte solo|Armar parejas
Mudanza exprés|Una agencia te ofrece vender los muebles antes del viaje.|Aceptar el lote|Pasarlos a los juveniles
Asiento vacío|Tu representante consiguió un palco para la final local.|Revender el abono autorizado|Invitar a los lesionados`),
    ...group('Lesiones', 'moral', 'disciplina', `
Una mala caída|El tobillo se hinchó. El médico autorizó solamente tareas sin impacto.|Recibir al plantel en casa|Cumplir la rutina de rehabilitación
La vuelta|Volvés después de una lesión. La recuperación te dejó con ganas de jugar.|Visitar a los pibes del club|Revisar el plan con el kinesiólogo`),
    ...group('Selección', 'liderazgo', 'quimica', `
Una bandera en el bolso|El juvenil del seleccionado no conoce a nadie en la concentración.|Presentarlo al cuerpo técnico|Sentarte con él en la cena
La cinta|El capitán de la selección te ofrece llevar la cinta en el amistoso.|Dar la charla previa|Compartir el gesto con el veterano`),
    ...group('Disciplina', 'disciplina', 'liderazgo', `
Cinco minutos tarde|El micro salió sin vos. La multa se descuenta a fin de mes.|Aceptar el reglamento|Proponer un sistema de avisos
El pito final|El asistente te pide diez minutos más cuando los pibes ya se cambiaron.|Volver a la cancha|Convencer al resto del plantel`),
    ...group('Vida personal', 'moral', 'resistencia', `
Domingo sin pelota|Por primera vez en meses tenés el domingo libre.|Prender la parrilla|Salir en bici con tu hermano
Amaneció nevando|La primera nevada de tu vida te agarra en un hotel.|Armar un muñeco con el plantel|Probar el gimnasio del hotel`),
    ...group('Dinero', 'dinero', 'moral', `
El primer ahorro|Tu representante encontró una oportunidad de inversión a corto plazo.|Dejarlo administrar el bono|Regalarle el viaje a tu familia
La camioneta|Un colega busca una camioneta como la tuya para llevar a los minis.|Cerrar la venta|Prestarla toda la temporada`),
    ...group('Momentos históricos', 'idolatria', 'liderazgo', `
La primera red|El club busca dónde colgar la red de la última final ganada.|Llevarla a la popular|Colgarla en el gimnasio de inferiores
Las llaves de la ciudad|La intendencia quiere homenajearte por la última vuelta olímpica.|Festejar en la plaza|Pedir que suba todo el plantel`)
];
