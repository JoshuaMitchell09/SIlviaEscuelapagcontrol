# Bitácora de la Maestra Silvia Telleria · 2027

Página web para llevar estudiantes, notas por bimestre (trabajo cotidiano, extra clase, exámenes y otros rubros) y una bitácora diaria.

## Cómo usarla
Abrí `index.html` en Chrome o Edge (doble clic). No necesita internet, ni instalación, ni contraseña.

- **Calificaciones**: el botón ＋ de cada rubro agrega una actividad. Escribí los puntos y la nota se calcula sola.
- **Porcentajes**: define el grado del grupo (1° a 6°), el peso de cada rubro (por defecto 40 / 20 / 40) y la nota para aprobar.
- **Curso 2027**: 2 bimestres, del 1 de marzo al 30 de noviembre (fechas editables en Porcentajes).
- **6° grado**: la prueba nacional cuenta en la nota final (por defecto 30 %, editable). De 1° a 5° la nota final es el promedio de los bimestres.
- **Archivos**:
  - Respaldo `.txt` para descargar y volver a cargar. En Chrome o Edge también se puede *vincular* un .txt que se actualiza solo.
  - Exportar a Excel (`.xlsx`) o `.csv`, e **importar de vuelta** los cambios hechos en Excel.
  - Informe en Word (`.doc`).

Los datos se guardan automáticamente en el navegador.
- **Eximidos**: en una actividad se escribe `E`, o con 🎓 en Estudiantes se exime a un estudiante de un rubro completo en un bimestre (o de la prueba de 6°). El peso de ese rubro se reparte entre los demás.
- **Cuotas**: para hojas, fotocopias o materiales. Se anota cuánto pagó cada estudiante o si trajo el material, y se ve quién debe y cuánto falta.
- **Ayudante IA** (botón 💬): responde dudas sobre cómo usar la página y consultas sobre los grupos. Sin clave funciona en modo básico (preguntas frecuentes). Con una clave de API de Anthropic (⚙️, se guarda solo en ese navegador) usa Claude. Por defecto los nombres de los estudiantes se envían como códigos (Est-01…).
