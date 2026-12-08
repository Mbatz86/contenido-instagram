# Asistente de contenido: @marcobatz.psicologo y @axis.aco.trading

- `contenido/`: un archivo JSON por publicación (láminas, texto, fecha, hora y estado: pendiente → aprobado → publicado).
- `render.js`: genera las láminas JPG de 1080×1350 con el estilo de cada cuenta (`node render.js`).
- `publicar.py`: publica en Instagram los posts aprobados cuya hora ya llegó, hora de Guatemala (`python3 publicar.py --prueba` para simular).
- `salida/`: láminas generadas y texto de cada post.
- `assets/`: foto de perfil para las portadas (`foto-perfil.png`).

Los tokens de Instagram nunca se guardan aquí: van como variables de entorno.
