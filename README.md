# Bitácora de la Maestra Silvia Telleria · 2027

Página web para llevar estudiantes, notas por bimestre (trabajo cotidiano, extra clase, exámenes y otros rubros) y una bitácora diaria.

## Cómo usarla
Abrí `index.html` en Chrome o Edge (doble clic). No necesita internet, ni instalación, ni contraseña.

- **Calificaciones**: el botón ＋ de cada rubro agrega una actividad. Escribí los puntos y la nota se calcula sola.
- **Porcentajes**: define el grado del grupo (1° a 6°), el peso de cada rubro (por defecto los del MEP para primaria, Reglamento 45509-MEP: Trabajo cotidiano 50, Tareas 10, Pruebas 35, Asistencia 5) y la nota para aprobar.
- **Curso 2027**: 2 periodos según el calendario del MEP (1 mar – 2 jul y 19 jul – 30 nov), editables en Porcentajes.
- **6° grado**: la prueba nacional cuenta en la nota final (por defecto 40 %, editable). De 1° a 5° la nota final es el promedio de los bimestres.
- **Archivos**:
  - Respaldo `.txt` para descargar y volver a cargar. En Chrome o Edge también se puede *vincular* un .txt que se actualiza solo.
  - Exportar a Excel (`.xlsx`) o `.csv`, e **importar de vuelta** los cambios hechos en Excel.
  - Informe en Word (`.doc`).

Los datos se guardan automáticamente en el navegador.
- **Eximidos**: en una actividad se escribe `E`, o con 🎓 en Estudiantes se exime a un estudiante de un rubro completo en un bimestre (o de la prueba de 6°). El peso de ese rubro se reparte entre los demás.
- **Cuotas**: para hojas, fotocopias o materiales. Se anota cuánto pagó cada estudiante o si trajo el material, y se ve quién debe y cuánto falta.
- **Ayuda** (botón ❓): asistente con un manual incorporado para resolver dudas de cómo usar la página. No usa internet ni IA; también responde quién debe cuotas, qué falta y quién va bajo.
- **Movimiento tranquilo**: el fondo está quieto y Silvia se queda en la esquina; si el aparato tiene activado "reducir movimiento", no se anima nada.
- **Eximirse de la última prueba (art. 49)**: la página revisa quién tiene 90 o más en el 1° bimestre y en cada rubro del 2° bimestre, y permite marcarlos como eximidos de la última prueba. La nota mínima de conducta se revisa aparte.
- **Lineamientos del MEP**: los valores oficiales están en `data/reglas-mep.json` (lo actualiza una revisión semanal). Al abrir, la página lo lee y, si cambió, actualiza sola los porcentajes, recalcula las notas, cambia fechas, prueba de 6° y nota para eximir, y muestra un resumen con botón Deshacer. Los grupos con porcentajes propios no se tocan.
- **Portada**: muestra la fecha y la hora.
